-- V29__product_pricing_tiers_and_history.sql
-- Multi-tier pricing (Super gros, Gros, Demi-gros, Détail, Box) with auto-calculation & audit log

-- 1. Add pricing tier columns and calculation modes to products table
ALTER TABLE products
    ADD COLUMN IF NOT EXISTS super_wholesale_price NUMERIC(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS demi_wholesale_price NUMERIC(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS box_price NUMERIC(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS retail_pricing_type VARCHAR(20) NOT NULL DEFAULT 'MANUAL',
    ADD COLUMN IF NOT EXISTS retail_margin_rate NUMERIC(6,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS wholesale_pricing_type VARCHAR(20) NOT NULL DEFAULT 'MANUAL',
    ADD COLUMN IF NOT EXISTS wholesale_margin_rate NUMERIC(6,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS super_wholesale_pricing_type VARCHAR(20) NOT NULL DEFAULT 'MANUAL',
    ADD COLUMN IF NOT EXISTS super_wholesale_margin_rate NUMERIC(6,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS demi_wholesale_pricing_type VARCHAR(20) NOT NULL DEFAULT 'MANUAL',
    ADD COLUMN IF NOT EXISTS demi_wholesale_margin_rate NUMERIC(6,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS box_pricing_type VARCHAR(20) NOT NULL DEFAULT 'MANUAL',
    ADD COLUMN IF NOT EXISTS box_margin_rate NUMERIC(6,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS min_profit_margin_rate NUMERIC(6,2) NOT NULL DEFAULT 0;

-- 2. Create product_price_history table for auditing price updates
CREATE TABLE IF NOT EXISTS product_price_history (
    id                          BIGSERIAL PRIMARY KEY,
    product_id                  BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    changed_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    changed_by                  VARCHAR(100),
    old_cost_price              NUMERIC(12,2),
    new_cost_price              NUMERIC(12,2),
    old_sale_price              NUMERIC(12,2),
    new_sale_price              NUMERIC(12,2),
    old_wholesale_price         NUMERIC(12,2),
    new_wholesale_price         NUMERIC(12,2),
    old_super_wholesale_price   NUMERIC(12,2),
    new_super_wholesale_price   NUMERIC(12,2),
    old_demi_wholesale_price    NUMERIC(12,2),
    new_demi_wholesale_price    NUMERIC(12,2),
    old_box_price               NUMERIC(12,2),
    new_box_price               NUMERIC(12,2),
    reason                      VARCHAR(255)
);

CREATE INDEX IF NOT EXISTS idx_pph_product_id ON product_price_history(product_id);
CREATE INDEX IF NOT EXISTS idx_pph_changed_at ON product_price_history(changed_at);
