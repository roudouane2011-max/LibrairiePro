-- V20__zakat.sql

CREATE TABLE zakat_settings (
    id                    BIGINT PRIMARY KEY DEFAULT 1,
    nisab_gold_grams      NUMERIC(10,3) NOT NULL DEFAULT 85,
    gold_price_per_gram   NUMERIC(12,2) NOT NULL DEFAULT 0,
    silver_price_per_gram NUMERIC(12,2) NOT NULL DEFAULT 0,
    nisab_basis           VARCHAR(10) NOT NULL DEFAULT 'GOLD',
    zakat_rate            NUMERIC(5,4) NOT NULL DEFAULT 0.0250,
    count_inventory       BOOLEAN NOT NULL DEFAULT TRUE,
    count_receivables     BOOLEAN NOT NULL DEFAULT TRUE,
    count_cash            BOOLEAN NOT NULL DEFAULT TRUE,
    count_supplier_debts  BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO zakat_settings (id) VALUES (1) ON CONFLICT DO NOTHING;

CREATE TABLE zakat_records (
    id                    BIGSERIAL PRIMARY KEY,
    record_year           VARCHAR(20) NOT NULL,
    calculation_date      DATE NOT NULL DEFAULT CURRENT_DATE,

    -- Assets at sale price
    inventory_value       NUMERIC(14,2) NOT NULL DEFAULT 0,
    receivables_value     NUMERIC(14,2) NOT NULL DEFAULT 0,
    cash_value            NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_assets          NUMERIC(14,2) NOT NULL DEFAULT 0,

    -- Liabilities
    supplier_debts        NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_liabilities     NUMERIC(14,2) NOT NULL DEFAULT 0,

    -- Calculation
    net_wealth            NUMERIC(14,2) NOT NULL DEFAULT 0,
    nisab_value           NUMERIC(14,2) NOT NULL DEFAULT 0,
    is_above_nisab        BOOLEAN NOT NULL DEFAULT FALSE,
    zakat_due             NUMERIC(14,2) NOT NULL DEFAULT 0,
    zakat_paid            NUMERIC(14,2) NOT NULL DEFAULT 0,
    payment_date          DATE,
    payment_notes         VARCHAR(1000),
    status                VARCHAR(20) NOT NULL DEFAULT 'DRAFT',

    created_by            BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_zakat_year ON zakat_records(record_year);
CREATE INDEX idx_zakat_status ON zakat_records(status);
