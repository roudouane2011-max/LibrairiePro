-- V14__backup_metadata.sql

CREATE TABLE backup_history (
    id            BIGSERIAL PRIMARY KEY,
    file_name     VARCHAR(200) NOT NULL,
    file_size     BIGINT NOT NULL DEFAULT 0,
    backup_type   VARCHAR(20) NOT NULL DEFAULT 'MANUAL',
    status        VARCHAR(20) NOT NULL DEFAULT 'SUCCESS',
    message       VARCHAR(1000),
    created_by    BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_backup_created ON backup_history(created_at);
