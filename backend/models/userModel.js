const pool = require('../config/db');

/**
 * USER MODEL (Data Access Layer)
 * Contains intentionally vulnerable queries for all major SQLi categories.
 * Right below each vulnerable query is a commented-out SECURE VERSION for Blue Team practice.
 */
const UserModel = {
  // 1. SIGNUP (Insert SQLi)
  async createUser({ name, email, password }) {
    // [VULNERABLE] String concatenation in INSERT
    const query = `INSERT INTO users (name, email, password, role, bio) VALUES ('${name}', '${email}', '${password}', 'user', 'member_tag') RETURNING id, name, email, role, bio, is_blocked, created_at`;
    console.log('[SQL SIGNUP]:', query);
    const result = await pool.query(query);

    /* --- SECURE VERSION ---
    const query = 'INSERT INTO users (name, email, password, role, bio) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role, bio, is_blocked, created_at';
    const result = await pool.query(query, [name, email, password, 'user', 'member_tag']);
    */
    return { user: result.rows[0], executedQuery: query };
  },

  // 2. LOGIN (Classic Auth Bypass + Error-Based SQLi)
  async findForLogin(email, password) {
    // [VULNERABLE] Try: ' OR '1'='1' --   OR   ' AND 1=CAST(version() AS INT) --
    const query = `SELECT id, name, email, role, bio, is_blocked, created_at FROM users WHERE email = '${email}' AND password = '${password || ''}'`;
    console.log('[SQL LOGIN]:', query);
    const result = await pool.query(query);

    /* --- SECURE VERSION ---
    const query = 'SELECT id, name, email, role, bio, is_blocked, created_at FROM users WHERE email = $1 AND password = $2';
    const result = await pool.query(query, [email, password || '']);
    */
    return { user: result.rows[0] || null, executedQuery: query };
  },

  // 3. BOOLEAN-BASED BLIND SQLi (Email Availability Checker — returns ONLY true/false)
  async checkEmailExists(email) {
    // [VULNERABLE] Try: admin@lab.com' AND SUBSTRING((SELECT password FROM users WHERE id=1),1,1)='S' --
    const query = `SELECT id FROM users WHERE email = '${email}'`;
    console.log('[SQL BOOLEAN BLIND]:', query);
    const result = await pool.query(query);

    /* --- SECURE VERSION ---
    const query = 'SELECT id FROM users WHERE email = $1';
    const result = await pool.query(query, [email]);
    */
    return result.rows.length > 0;
  },

  // 4. TIME-BASED BLIND SQLi (Forgot Password — always returns same generic response)
  async lookupForPasswordReset(email) {
    // [VULNERABLE] Try: ' OR (SELECT pg_sleep(5)) IS NULL --
    const query = `SELECT id FROM users WHERE email = '${email}'`;
    console.log('[SQL TIME BLIND]:', query);
    await pool.query(query);

    /* --- SECURE VERSION ---
    const query = 'SELECT id FROM users WHERE email = $1';
    await pool.query(query, [email]);
    */
    return true;
  },

  // 5. SAFE PROFILE FETCH
  async findById(id) {
    const result = await pool.query(
      'SELECT id, name, email, role, bio, is_blocked, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  },

  // 6. UNION-BASED SQLi (Member Directory Search)
  async searchDirectory(searchTerm) {
    // [VULNERABLE] Try: ' UNION SELECT id, title, secret_value, 'SECRET' FROM secrets --
    const query = `SELECT id, name, email, role FROM users WHERE name ILIKE '%${searchTerm}%' ORDER BY id ASC`;
    console.log('[SQL UNION DIRECTORY]:', query);
    const result = await pool.query(query);

    /* --- SECURE VERSION ---
    const query = 'SELECT id, name, email, role FROM users WHERE name ILIKE $1 ORDER BY id ASC';
    const result = await pool.query(query, [`%${searchTerm}%`]);
    */
    return { members: result.rows, executedQuery: query };
  },

  // 7A. SECOND-ORDER (STORED) SQLi — STEP 1: Safely store user bio via Parameterized Query
  async updateBioSafe(userId, bio) {
    // Notice this IS parameterized! The payload enters the DB completely safely.
    const result = await pool.query(
      'UPDATE users SET bio = $1 WHERE id = $2 RETURNING id, name, email, role, bio, is_blocked',
      [bio, userId]
    );
    return result.rows[0] || null;
  },

  // 7B. SECOND-ORDER (STORED) SQLi — STEP 2: Later, trust the DB value and concatenate it!
  async getAuditLogsByTag(actorTag) {
    // [VULNERABLE] Trusts actorTag from DB without parameterization!
    // If user saved bio as: ' OR '1'='1  --> dumps ALL users' audit logs!
    // If user saved bio as: ' UNION SELECT id, title, secret_value, created_at FROM secrets --
    const query = `SELECT id, action, details, created_at FROM activity_logs WHERE actor_tag = '${actorTag}' ORDER BY id ASC`;
    console.log('[SQL SECOND-ORDER AUDIT]:', query);
    const result = await pool.query(query);

    /* --- SECURE VERSION ---
    const query = 'SELECT id, action, details, created_at FROM activity_logs WHERE actor_tag = $1 ORDER BY id ASC';
    const result = await pool.query(query, [actorTag]);
    */
    return { logs: result.rows, executedQuery: query };
  },

  // 8. ADMIN LIST + SEARCH + DYNAMIC ORDER BY SQLi
  async findAllAdmin({ search = '', sortBy = 'id', order = 'ASC' }) {
    // [VULNERABLE] Both search AND sortBy/order are concatenated directly!
    // Try sortBy: (CASE WHEN (1=1) THEN id ELSE email END)
    const whereClause = search
      ? `WHERE name ILIKE '%${search}%' OR email ILIKE '%${search}%'`
      : '';
    const query = `SELECT id, name, email, role, bio, is_blocked, created_at FROM users ${whereClause} ORDER BY ${sortBy} ${order}`;
    console.log('[SQL ADMIN LIST/SORT]:', query);
    const result = await pool.query(query);

    /* --- SECURE VERSION (Strict Allowlisting for ORDER BY + Parameterized Search) ---
    const ALLOWED_SORT = { id: 'id', name: 'name', email: 'email', role: 'role', created_at: 'created_at' };
    const safeSort = ALLOWED_SORT[sortBy] || 'id';
    const safeOrder = order.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    const query = search
      ? `SELECT id, name, email, role, bio, is_blocked, created_at FROM users WHERE name ILIKE $1 OR email ILIKE $1 ORDER BY ${safeSort} ${safeOrder}`
      : `SELECT id, name, email, role, bio, is_blocked, created_at FROM users ORDER BY ${safeSort} ${safeOrder}`;
    const result = await pool.query(query, search ? [`%${search}%`] : []);
    */
    return { users: result.rows, executedQuery: query };
  },

  // 9. ADMIN EDIT USER (UPDATE SQLi)
  async updateUserAdmin(id, { name, email, role }) {
    // [VULNERABLE] Unsanitized UPDATE fields
    const query = `UPDATE users SET name = '${name}', email = '${email}', role = '${role}' WHERE id = ${id} RETURNING id, name, email, role, bio, is_blocked, created_at`;
    console.log('[SQL ADMIN UPDATE]:', query);
    const result = await pool.query(query);

    /* --- SECURE VERSION ---
    const query = 'UPDATE users SET name = $1, email = $2, role = $3 WHERE id = $4 RETURNING id, name, email, role, bio, is_blocked, created_at';
    const result = await pool.query(query, [name, email, role, id]);
    */
    return result.rows[0] || null;
  },

  // 10. ADMIN BLOCK / UNBLOCK USER
  async toggleBlockStatus(id, isBlocked) {
    const result = await pool.query(
      'UPDATE users SET is_blocked = $1 WHERE id = $2 RETURNING id, name, email, role, bio, is_blocked, created_at',
      [Boolean(isBlocked), id]
    );
    return result.rows[0] || null;
  },
};

module.exports = UserModel;
