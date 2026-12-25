-- V28: Multi-Warehouse Inventory System for LibrairiePro
-- EL GOLEA DEV - Safe, non-destructive migration supporting multiple warehouses per product

-- 1. Create warehouses table
CREATE TABLE IF NOT EXISTS warehouses (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE,
    name VARCHAR(200) NOT NULL,
    address VARCHAR(500),
    phone VARCHAR(50),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_warehouses_active ON warehouses(active);
CREATE INDEX IF NOT EXISTS idx_warehouses_is_default ON warehouses(is_default);

-- 2. Seed initial default warehouses (safe: ON CONFLICT DO NOTHING)
INSERT INTO warehouses (name, code, address, is_default, active, created_at, updated_at)
VALUES 
    ('المستودع الرئيسي', 'WH-MAIN', 'المقر الرئيسي للمؤسسة', true, true, NOW(), NOW()),
    ('المحل رقم 1', 'STORE-01', 'نقطة البيع رقم 1', false, true, NOW(), NOW()),
    ('المحل رقم 2', 'STORE-02', 'نقطة البيع رقم 2', false, true, NOW(), NOW()),
    ('مستودع التخزين', 'WH-STORAGE', 'مستودع التخزين المركزي', false, true, NOW(), NOW())
ON CONFLICT (code) DO NOTHING;

-- 3. Add warehouse_id to products table (foreign key to warehouses)
ALTER TABLE products ADD COLUMN IF NOT EXISTS warehouse_id BIGINT REFERENCES warehouses(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_products_warehouse_id ON products(warehouse_id);

-- Update existing products to point to the default warehouse
UPDATE products 
SET warehouse_id = (SELECT id FROM warehouses WHERE is_default = true LIMIT 1)
WHERE warehouse_id IS NULL;

-- 4. Create product_warehouse_stocks table for per-warehouse inventory tracking
CREATE TABLE IF NOT EXISTS product_warehouse_stocks (
    id BIGSERIAL PRIMARY KEY,
    product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    warehouse_id BIGINT NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
    quantity NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
    min_stock NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_product_warehouse UNIQUE (product_id, warehouse_id)
);

CREATE INDEX IF NOT EXISTS idx_pws_product_id ON product_warehouse_stocks(product_id);
CREATE INDEX IF NOT EXISTS idx_pws_warehouse_id ON product_warehouse_stocks(warehouse_id);

-- Populate product_warehouse_stocks for all existing products from their current_stock
INSERT INTO product_warehouse_stocks (product_id, warehouse_id, quantity, min_stock, updated_at)
SELECT p.id, 
       COALESCE(p.warehouse_id, (SELECT id FROM warehouses WHERE is_default = true LIMIT 1)), 
       COALESCE(p.current_stock, 0.000), 
       COALESCE(p.min_stock, 0.000), 
       NOW()
FROM products p
ON CONFLICT (product_id, warehouse_id) DO UPDATE 
SET quantity = EXCLUDED.quantity,
    min_stock = EXCLUDED.min_stock,
    updated_at = NOW();

-- 5. Add warehouse_id to stock_movements
ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS warehouse_id BIGINT REFERENCES warehouses(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_stock_movements_warehouse ON stock_movements(warehouse_id);

UPDATE stock_movements 
SET warehouse_id = (SELECT id FROM warehouses WHERE is_default = true LIMIT 1)
WHERE warehouse_id IS NULL;

-- 6. Add warehouse_id to operational tables (nullable, safe for existing records)
ALTER TABLE sales ADD COLUMN IF NOT EXISTS warehouse_id BIGINT REFERENCES warehouses(id) ON DELETE SET NULL;
ALTER TABLE sale_items ADD COLUMN IF NOT EXISTS warehouse_id BIGINT REFERENCES warehouses(id) ON DELETE SET NULL;
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS warehouse_id BIGINT REFERENCES warehouses(id) ON DELETE SET NULL;
ALTER TABLE purchase_order_lines ADD COLUMN IF NOT EXISTS warehouse_id BIGINT REFERENCES warehouses(id) ON DELETE SET NULL;
ALTER TABLE sale_returns ADD COLUMN IF NOT EXISTS warehouse_id BIGINT REFERENCES warehouses(id) ON DELETE SET NULL;
ALTER TABLE purchase_returns ADD COLUMN IF NOT EXISTS warehouse_id BIGINT REFERENCES warehouses(id) ON DELETE SET NULL;
