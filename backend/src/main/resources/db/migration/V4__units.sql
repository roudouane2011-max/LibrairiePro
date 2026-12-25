-- V4__units.sql
-- Units of measure for products

CREATE TABLE units (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(50)  NOT NULL,
    name_ar         VARCHAR(50),
    code            VARCHAR(20)  NOT NULL UNIQUE,
    symbol          VARCHAR(10),
    type            VARCHAR(20)  NOT NULL DEFAULT 'COUNT',
    allow_decimals  BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order      INT          NOT NULL DEFAULT 0,
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_units_active ON units(active);
CREATE INDEX idx_units_type   ON units(type);

INSERT INTO units (name, name_ar, code, symbol, type, allow_decimals, sort_order) VALUES
    ('Piece',    'قطعة',    'PCS',  'pc',  'COUNT',  FALSE, 10),
    ('Box',      'علبة',    'BOX',  'box', 'COUNT',  FALSE, 20),
    ('Pack',     'حزمة',    'PACK', 'pk',  'COUNT',  FALSE, 30),
    ('Kilogram', 'كيلوغرام','KG',   'kg',  'WEIGHT', TRUE,  40),
    ('Gram',     'غرام',    'G',    'g',   'WEIGHT', TRUE,  50),
    ('Liter',    'لتر',     'L',    'L',   'VOLUME', TRUE,  60),
    ('Milliliter','مليلتر', 'ML',   'ml',  'VOLUME', TRUE,  70),
    ('Meter',    'متر',     'M',    'm',   'LENGTH', TRUE,  80),
    ('Centimeter','سنتيمتر','CM',   'cm',  'LENGTH', TRUE,  90);
