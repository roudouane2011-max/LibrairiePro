-- V31__role_accountant_and_permissions.sql
-- Add ROLE_ACCOUNTANT and user_permissions table for granular access control

INSERT INTO roles (name, description) VALUES
    ('ROLE_ACCOUNTANT', 'Accountant - Accounting, customer sales and finance')
ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS user_permissions (
    user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    permission VARCHAR(100) NOT NULL,
    PRIMARY KEY (user_id, permission)
);

CREATE INDEX IF NOT EXISTS idx_user_permissions_user ON user_permissions(user_id);
