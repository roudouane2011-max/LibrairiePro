-- V22__users_must_change_password.sql
-- Enforce mandatory password change on first login for default/admin accounts

ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT FALSE;

-- If admin user exists, flag to require password change
UPDATE users SET must_change_password = TRUE WHERE username = 'admin';
