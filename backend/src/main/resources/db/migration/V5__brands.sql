-- V5__brands.sql
-- Product brands / publishers

CREATE TABLE brands (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    name_ar     VARCHAR(100),
    code        VARCHAR(30)  UNIQUE,
    description VARCHAR(500),
    country     VARCHAR(50),
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_brands_active ON brands(active);
CREATE INDEX idx_brands_name   ON brands(name);
