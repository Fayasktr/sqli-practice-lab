-- SentinelLab MVC SQLi Sandbox Schema & Seed Data
DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS secrets;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(150) NOT NULL, -- Plaintext intentionally for SQLi Lab
  role VARCHAR(20) NOT NULL DEFAULT 'user', -- 'admin' | 'user'
  bio VARCHAR(255) NOT NULL DEFAULT 'standard_member',
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bonus table for UNION-based & Second-Order SQLi extraction
CREATE TABLE secrets (
  id SERIAL PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  secret_value VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table used to demonstrate Second-Order (Stored) SQL Injection
CREATE TABLE activity_logs (
  id SERIAL PRIMARY KEY,
  actor_tag VARCHAR(255) NOT NULL,
  action VARCHAR(100) NOT NULL,
  details VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO users (name, email, password, role, bio, is_blocked) VALUES
  ('System Admin', 'admin@lab.com', 'SuperSecretAdmin@2026', 'admin', 'admin_tag', FALSE),
  ('Alex Mercer', 'alex@lab.com', 'alex123', 'user', 'alex_tag', FALSE),
  ('Maya Lin', 'maya@lab.com', 'maya123', 'user', 'maya_tag', FALSE),
  ('Rohan Verma', 'rohan@lab.com', 'rohan123', 'user', 'rohan_tag', TRUE),
  ('Sara Khan', 'sara@lab.com', 'sara123', 'user', 'sara_tag', FALSE);

INSERT INTO secrets (title, secret_value) VALUES
  ('API_MASTER_KEY', 'sk_live_98234_sqli_lab_flag_01'),
  ('DB_VAULT_FLAG', 'FLAG{union_select_cross_table_success}'),
  ('SECOND_ORDER_FLAG', 'FLAG{stored_sqli_triggered_successfully}');

INSERT INTO activity_logs (actor_tag, action, details) VALUES
  ('admin_tag', 'SYSTEM_BOOT', 'Initialized SentinelLab root policies'),
  ('admin_tag', 'SECRET_ROTATION', 'Rotated vault key: sk_live_98234_sqli_lab_flag_01'),
  ('alex_tag', 'LOGIN', 'Alex logged in from 127.0.0.1'),
  ('maya_tag', 'PROFILE_UPDATE', 'Maya updated notification preferences'),
  ('rohan_tag', 'ACCOUNT_BLOCKED', 'Blocked due to suspicious API traffic');
