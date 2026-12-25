-- V10__licensing.sql

CREATE TABLE licenses (
    id                BIGSERIAL PRIMARY KEY,
    license_key       VARCHAR(64) NOT NULL UNIQUE,
    customer_name     VARCHAR(200),
    customer_phone    VARCHAR(30),
    customer_email    VARCHAR(100),
    company_name      VARCHAR(200),
    plan              VARCHAR(20) NOT NULL DEFAULT 'BASIC',
    max_devices       INT NOT NULL DEFAULT 1,
    issued_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at        TIMESTAMPTZ,
    activated_at      TIMESTAMPTZ,
    status            VARCHAR(20) NOT NULL DEFAULT 'ISSUED',
    notes             VARCHAR(500)
);

CREATE INDEX idx_licenses_key    ON licenses(license_key);
CREATE INDEX idx_licenses_status ON licenses(status);

CREATE TABLE license_devices (
    id            BIGSERIAL PRIMARY KEY,
    license_id    BIGINT NOT NULL REFERENCES licenses(id) ON DELETE CASCADE,
    device_id     VARCHAR(64) NOT NULL,
    device_name   VARCHAR(100),
    activated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at  TIMESTAMPTZ,
    UNIQUE(license_id, device_id)
);

CREATE INDEX idx_license_dev_license ON license_devices(license_id);
CREATE INDEX idx_license_dev_device  ON license_devices(device_id);
