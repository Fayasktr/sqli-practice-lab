# SentinelLab — SQL Injection Practice App

An intentionally vulnerable User Management app (React + Express + PostgreSQL) built to learn **how SQL Injection works** and **how to fix it**.

> **Warning:** For local/lab learning only. Never deploy this publicly without restricting access.

---

## Test Accounts

| Email | Password | Role |
| :--- | :--- | :--- |
| `admin@lab.com` | `SuperSecretAdmin@2026` | `admin` |
| `alex@lab.com` | `alex123` | `user` |
| `maya@lab.com` | `maya123` | `user` |
| `rohan@lab.com` | `rohan123` | `user` *(blocked)* |
| `sara@lab.com` | `sara123` | `user` |

---

## Vulnerabilities, How to Try Them, and How to Fix Them

### 1. Login Auth Bypass
- **Where:** Login (`POST /api/auth/login`)
- **The Issue:** User input is joined straight into the SQL string (`WHERE email = '${email}' ...`), so quotes break out of the string and change the SQL logic.
- **How to Try:** Enter `' OR '1'='1' --` as Email (any password) -> logs in as Admin. Or use `alex@lab.com' --` -> logs in as Alex without a password.
- **How to Solve:** Use parameterized queries (`$1, $2`):
  ```js
  await pool.query('SELECT ... FROM users WHERE email = $1 AND password = $2', [email, password]);
  ```

### 2. Error-Based SQLi
- **Where:** Login, Sign Up, Directory, Audit Logs, Admin Panel
- **The Issue:** The query crashes on invalid SQL/types, and the backend sends the raw PostgreSQL error (`dbError`) back to the user.
- **How to Try:** Enter `' AND 1=CAST(version() AS INT) --` -> leaks the PostgreSQL version in the error box.
- **How to Solve:** Parameterize all queries, and hide raw database errors (`err.message`) from API responses.

### 3. Sign Up `INSERT` SQLi (Privilege Escalation)
- **Where:** Sign Up (`POST /api/auth/signup`)
- **The Issue:** `name`, `email`, and `password` are glued directly into `INSERT INTO users (...) VALUES (...)`.
- **How to Try:** Enter password:
  `pass123', 'admin', 'pwned') RETURNING id, name, email, role, bio, is_blocked, created_at --`
  -> creates a new user with `role = 'admin'`.
- **How to Solve:** Pass values as parameters (`$1, $2, $3`) instead of string interpolation.

### 4. Member Directory `UNION` SQLi
- **Where:** Home -> Member Directory (`GET /api/users/directory?q=...`)
- **The Issue:** Search term `q` is joined into `ILIKE '%${searchTerm}%'`.
- **How to Try:**
  - Read hidden secrets: `' UNION SELECT id, title, secret_value, 'SECRET' FROM secrets --`
  - Read all passwords: `' UNION SELECT id, name, password, role FROM users --`
- **How to Solve:** Parameterize the `ILIKE` pattern:
  ```js
  await pool.query('SELECT id, name, email, role FROM users WHERE name ILIKE $1 ORDER BY id ASC', [`%${searchTerm}%`]);
  ```

### 5. Second-Order (Stored) SQLi
- **Where:** Home -> Activity Tag (`PUT /api/users/me/bio` -> `GET /api/users/me/audit-logs`)
- **The Issue:** Step 1 saves your tag **safely** using `$1`, so the payload sits harmlessly in the database. Step 2 trusts that database value and joins it directly into a SQL string.
- **How to Try:**
  1. Save tag: `' OR '1'='1` *(or `' UNION SELECT id, title, secret_value, created_at FROM secrets --`)*
  2. Click **Load Audit Logs** -> leaks Admin's logs or the `secrets` table.
- **How to Solve:** Always parameterize queries — even when using data read from your own database.

### 6. Admin Search & Dynamic `ORDER BY` SQLi
- **Where:** Admin Panel (`GET /api/admin/users?search=&sortBy=&order=`)
- **The Issue:** `search`, `sortBy`, and `order` are all concatenated into SQL. Note that `$1` parameters cannot be used for column names in `ORDER BY`.
- **How to Try:**
  - Search box: `' UNION SELECT id, title, secret_value, 'admin', 'tag', FALSE, created_at FROM secrets --`
  - Burp / `curl`: change `sortBy` to `(CASE WHEN (1=1) THEN id ELSE email END)` to test blind conditions via sort order.
- **How to Solve:** Parameterize `search`, and validate `sortBy` / `order` against a strict allowlist:
  ```js
  const ALLOWED_SORT = { id: 'id', name: 'name', email: 'email', role: 'role' };
  const safeSort = ALLOWED_SORT[sortBy] || 'id';
  const safeOrder = order.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
  ```

### 7. Admin `UPDATE` SQLi
- **Where:** Admin Panel -> Edit User (`PUT /api/admin/users/:id`)
- **The Issue:** `name`, `email`, `role`, and `:id` are joined directly into `UPDATE users SET ...`.
- **How to Try:** Edit a user and set **Name** to `Alex', bio = (SELECT secret_value FROM secrets LIMIT 1) WHERE id = 2 --`.
- **How to Solve:** Use `$1, $2, $3, $4` parameters for all columns and `WHERE id = $4`.

### 8. Boolean-Based Blind SQLi *(API only — Burp / `curl`)*
- **Where:** `GET /api/auth/check-email?email=...`
- **The Issue:** Errors are hidden, but the API still returns `{"exists": true}` or `{"exists": false}` based on a SQL query built with string concatenation.
- **How to Try:**
  ```bash
  curl -G "http://localhost:5000/api/auth/check-email" \
    --data-urlencode "email=admin@lab.com' AND SUBSTRING((SELECT password FROM users WHERE id=1),1,1)='S' --"
  ```
- **How to Solve:** Use `WHERE email = $1` with `[email]`.

### 9. Time-Based Blind SQLi *(API only — Burp / `curl`)*
- **Where:** `POST /api/auth/forgot-password`
- **The Issue:** The response message is always identical, so an attacker uses `pg_sleep()` to infer true/false from how long the server takes to reply.
- **How to Try:**
  ```bash
  curl -w "\nTime: %{time_total}s\n" -X POST "http://localhost:5000/api/auth/forgot-password" \
    -H "Content-Type: application/json" \
    -d '{"email": "'\'' OR (SELECT pg_sleep(5)) IS NULL --"}'
  ```
- **How to Solve:** Use `WHERE email = $1` with `[email]`.

---

## Other Security Issues in This App

- **Stacked Queries:** Raw `pool.query(sql)` without parameters allows `;` to chain extra queries (`'; UPDATE ... --`). Parameterized queries block this automatically.
- **Plaintext Passwords** ([database/init.sql](database/init.sql)): Passwords are stored without hashing. **Fix:** Hash passwords with `bcrypt` or `argon2`.
- **Weak Default JWT Secret** ([backend/middleware/authMiddleware.js](backend/middleware/authMiddleware.js)): Defaults to `super_simple_lab_secret_key`. **Fix:** Set a strong random `JWT_SECRET` in `.env`.

---

## Practice Fixing the Code

Open [backend/models/userModel.js](backend/models/userModel.js) — right under each vulnerable query there is a commented-out **`SECURE VERSION`**. Swap one in, restart the backend, and test your payload again to verify it is blocked.
