const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const config = {
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT) || 5432,
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'password123',
};

const dbName = process.env.PGDATABASE || 'sqli_lab';

async function initDatabase() {
  // Step 1: Connect to default 'postgres' DB and create 'sqli_lab' if missing
  const adminClient = new Client({ ...config, database: 'postgres' });
  try {
    await adminClient.connect();
    const check = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );
    if (check.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE ${dbName}`);
      console.log(`Created database "${dbName}".`);
    } else {
      console.log(`Database "${dbName}" already exists.`);
    }
  } finally {
    await adminClient.end();
  }

  // Step 2: Connect to target DB and run database/init.sql
  const dbClient = new Client({ ...config, database: dbName });
  try {
    await dbClient.connect();
    const sqlPath = path.join(__dirname, '..', '..', 'database', 'init.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    await dbClient.query(sql);
    console.log('Tables created and seed data inserted successfully!');
  } finally {
    await dbClient.end();
  }
}

initDatabase().catch((err) => {
  console.error('Database initialization failed:', err.message);
  console.error('Hint: Check that PostgreSQL is running and PGPASSWORD in backend/.env is correct.');
  process.exit(1);
});
