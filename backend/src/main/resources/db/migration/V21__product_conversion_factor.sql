-- V21__product_conversion_factor.sql
-- Add conversion factor (how many base units in this product's unit)
-- Example: 1 Box of pens = 100 pieces → conversion_factor = 100

ALTER TABLE products
    ADD COLUMN IF NOT EXISTS conversion_factor NUMERIC(12,3) NOT NULL DEFAULT 1;

-- Default = 1 (for pieces, kg, liters, etc.)
UPDATE products SET conversion_factor = 1 WHERE conversion_factor IS NULL;

CREATE INDEX IF NOT EXISTS idx_products_conversion ON products(conversion_factor);
