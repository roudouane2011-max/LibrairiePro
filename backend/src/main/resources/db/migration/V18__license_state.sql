-- V18__license_state.sql
-- Local license state (single row)

CREATE TABLE license_state (
    id                       BIGINT PRIMARY KEY DEFAULT 1,
    installation_id          VARCHAR(100) NOT NULL,
    hardware_guid            VARCHAR(200) NOT NULL,
    license_key              VARCHAR(100),
    product_code             VARCHAR(50),
    effective_plan           VARCHAR(30),
    license_status           VARCHAR(30),
    account_status           VARCHAR(30),
    client_code              VARCHAR(50),
    shop_name                VARCHAR(200),
    owner_name               VARCHAR(200),
    phone                    VARCHAR(50),
    unlocked_features        TEXT,
    remote_disabled          BOOLEAN DEFAULT FALSE,
    disable_reason           VARCHAR(500),
    issued_at                TIMESTAMPTZ,
    valid_until              TIMESTAMPTZ,
    expires_at               TIMESTAMPTZ,
    nonce                    VARCHAR(100),
    signature                TEXT,
    signature_valid          BOOLEAN DEFAULT FALSE,
    last_handshake_at        TIMESTAMPTZ,
    last_handshake_success   BOOLEAN,
    last_handshake_error     VARCHAR(1000),
    created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Force single-row table
ALTER TABLE license_state ADD CONSTRAINT single_row CHECK (id = 1);
