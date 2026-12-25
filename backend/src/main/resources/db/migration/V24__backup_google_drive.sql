-- V24__backup_google_drive.sql

ALTER TABLE backup_history
    ADD COLUMN IF NOT EXISTS gdrive_status VARCHAR(50) DEFAULT 'NOT_SYNCED',
    ADD COLUMN IF NOT EXISTS gdrive_file_id VARCHAR(255),
    ADD COLUMN IF NOT EXISTS gdrive_uploaded_at TIMESTAMPTZ;

INSERT INTO system_settings (setting_key, setting_value, category)
VALUES
    ('backup.gdrive_enabled', 'false', 'BACKUP'),
    ('backup.gdrive_mode', 'WEBHOOK', 'BACKUP'),
    ('backup.gdrive_webhook_url', '', 'BACKUP'),
    ('backup.gdrive_folder_path', '', 'BACKUP'),
    ('backup.gdrive_folder_id', '', 'BACKUP'),
    ('backup.auto_backup_enabled', 'false', 'BACKUP')
ON CONFLICT (setting_key) DO NOTHING;
