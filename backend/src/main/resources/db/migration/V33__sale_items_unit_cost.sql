-- V33__sale_items_unit_cost.sql
-- Stores the actual cost of each sold item at the time of sale.
-- This is required for accurate COGS calculation (purchase price may change later).

ALTER TABLE sale_items
    ADD COLUMN IF NOT EXISTS unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0;

-- Backfill from current product cost for historical rows (best-effort)
UPDATE sale_items si
SET unit_cost = COALESCE(p.cost_price, 0)
FROM products p
WHERE si.product_id = p.id
  AND si.unit_cost = 0;

COMMENT ON COLUMN sale_items.unit_cost IS
    'Cost of the product at the time of sale — used for accurate COGS.';
