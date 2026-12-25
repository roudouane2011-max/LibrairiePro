-- V11__purchases.sql

CREATE TABLE purchase_orders (
    id                BIGSERIAL PRIMARY KEY,
    order_number      VARCHAR(30) NOT NULL UNIQUE,
    supplier_id       BIGINT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
    user_id           BIGINT REFERENCES users(id) ON DELETE SET NULL,
    status            VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    order_date        DATE NOT NULL DEFAULT CURRENT_DATE,
    expected_date     DATE,
    received_date     TIMESTAMPTZ,
    subtotal          NUMERIC(12,2) NOT NULL DEFAULT 0,
    discount_amount   NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_amount        NUMERIC(12,2) NOT NULL DEFAULT 0,
    total             NUMERIC(12,2) NOT NULL DEFAULT 0,
    paid_amount       NUMERIC(12,2) NOT NULL DEFAULT 0,
    notes             VARCHAR(500),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_po_supplier ON purchase_orders(supplier_id);
CREATE INDEX idx_po_status   ON purchase_orders(status);
CREATE INDEX idx_po_date     ON purchase_orders(order_date);

CREATE TABLE purchase_order_lines (
    id                BIGSERIAL PRIMARY KEY,
    purchase_order_id BIGINT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    product_id        BIGINT REFERENCES products(id) ON DELETE SET NULL,
    product_name      VARCHAR(200) NOT NULL,
    product_sku       VARCHAR(50),
    quantity_ordered  NUMERIC(12,3) NOT NULL,
    quantity_received NUMERIC(12,3) NOT NULL DEFAULT 0,
    unit_cost         NUMERIC(12,2) NOT NULL,
    discount          NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_rate          NUMERIC(5,2)  NOT NULL DEFAULT 0,
    line_total        NUMERIC(12,2) NOT NULL
);

CREATE INDEX idx_pol_order   ON purchase_order_lines(purchase_order_id);
CREATE INDEX idx_pol_product ON purchase_order_lines(product_id);

CREATE TABLE supplier_payments (
    id            BIGSERIAL PRIMARY KEY,
    supplier_id   BIGINT NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
    po_id         BIGINT REFERENCES purchase_orders(id) ON DELETE SET NULL,
    amount        NUMERIC(12,2) NOT NULL,
    payment_method VARCHAR(20) NOT NULL DEFAULT 'CASH',
    reference     VARCHAR(100),
    notes         VARCHAR(500),
    paid_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by    BIGINT REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_sp_supplier ON supplier_payments(supplier_id);
CREATE INDEX idx_sp_po       ON supplier_payments(po_id);

CREATE SEQUENCE po_number_seq START 1;
