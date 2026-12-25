-- V9__sales.sql

CREATE TABLE sales (
    id                BIGSERIAL PRIMARY KEY,
    sale_number       VARCHAR(30) NOT NULL UNIQUE,
    customer_id       BIGINT REFERENCES customers(id) ON DELETE SET NULL,
    user_id           BIGINT REFERENCES users(id) ON DELETE SET NULL,
    subtotal          NUMERIC(12,2) NOT NULL DEFAULT 0,
    discount_amount   NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_amount        NUMERIC(12,2) NOT NULL DEFAULT 0,
    total             NUMERIC(12,2) NOT NULL DEFAULT 0,
    paid_amount       NUMERIC(12,2) NOT NULL DEFAULT 0,
    change_amount     NUMERIC(12,2) NOT NULL DEFAULT 0,
    payment_method    VARCHAR(20) NOT NULL DEFAULT 'CASH',
    status            VARCHAR(20) NOT NULL DEFAULT 'COMPLETED',
    notes             VARCHAR(500),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sales_created   ON sales(created_at);
CREATE INDEX idx_sales_customer  ON sales(customer_id);
CREATE INDEX idx_sales_status    ON sales(status);

CREATE TABLE sale_items (
    id            BIGSERIAL PRIMARY KEY,
    sale_id       BIGINT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id    BIGINT REFERENCES products(id) ON DELETE SET NULL,
    product_name  VARCHAR(200) NOT NULL,
    product_sku   VARCHAR(50),
    quantity      NUMERIC(12,3) NOT NULL,
    unit_price    NUMERIC(12,2) NOT NULL,
    discount      NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_rate      NUMERIC(5,2)  NOT NULL DEFAULT 0,
    line_total    NUMERIC(12,2) NOT NULL
);

CREATE INDEX idx_sale_items_sale ON sale_items(sale_id);

CREATE SEQUENCE sale_number_seq START 1;
