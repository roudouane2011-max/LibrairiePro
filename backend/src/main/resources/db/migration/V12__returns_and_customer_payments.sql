-- V12__returns_and_customer_payments.sql

-- Sale returns
CREATE TABLE sale_returns (
    id              BIGSERIAL PRIMARY KEY,
    return_number   VARCHAR(30) NOT NULL UNIQUE,
    sale_id         BIGINT NOT NULL REFERENCES sales(id) ON DELETE RESTRICT,
    customer_id     BIGINT REFERENCES customers(id) ON DELETE SET NULL,
    user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    subtotal        NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_amount      NUMERIC(12,2) NOT NULL DEFAULT 0,
    total           NUMERIC(12,2) NOT NULL DEFAULT 0,
    refund_method   VARCHAR(20) NOT NULL DEFAULT 'CASH',
    reason          VARCHAR(500),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sr_sale     ON sale_returns(sale_id);
CREATE INDEX idx_sr_customer ON sale_returns(customer_id);

CREATE TABLE sale_return_items (
    id              BIGSERIAL PRIMARY KEY,
    sale_return_id  BIGINT NOT NULL REFERENCES sale_returns(id) ON DELETE CASCADE,
    product_id      BIGINT REFERENCES products(id) ON DELETE SET NULL,
    product_name    VARCHAR(200) NOT NULL,
    quantity        NUMERIC(12,3) NOT NULL,
    unit_price      NUMERIC(12,2) NOT NULL,
    tax_rate        NUMERIC(5,2)  NOT NULL DEFAULT 0,
    line_total      NUMERIC(12,2) NOT NULL
);

CREATE INDEX idx_sri_return ON sale_return_items(sale_return_id);

-- Purchase returns
CREATE TABLE purchase_returns (
    id              BIGSERIAL PRIMARY KEY,
    return_number   VARCHAR(30) NOT NULL UNIQUE,
    po_id           BIGINT REFERENCES purchase_orders(id) ON DELETE SET NULL,
    supplier_id     BIGINT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
    user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    total           NUMERIC(12,2) NOT NULL DEFAULT 0,
    reason          VARCHAR(500),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pr_supplier ON purchase_returns(supplier_id);
CREATE INDEX idx_pr_po       ON purchase_returns(po_id);

CREATE TABLE purchase_return_items (
    id                  BIGSERIAL PRIMARY KEY,
    purchase_return_id  BIGINT NOT NULL REFERENCES purchase_returns(id) ON DELETE CASCADE,
    product_id          BIGINT REFERENCES products(id) ON DELETE SET NULL,
    product_name        VARCHAR(200) NOT NULL,
    quantity            NUMERIC(12,3) NOT NULL,
    unit_cost           NUMERIC(12,2) NOT NULL,
    line_total          NUMERIC(12,2) NOT NULL
);

CREATE INDEX idx_pri_return ON purchase_return_items(purchase_return_id);

-- Customer payments (debt collection)
CREATE TABLE customer_payments (
    id              BIGSERIAL PRIMARY KEY,
    customer_id     BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    sale_id         BIGINT REFERENCES sales(id) ON DELETE SET NULL,
    amount          NUMERIC(12,2) NOT NULL,
    payment_method  VARCHAR(20) NOT NULL DEFAULT 'CASH',
    reference       VARCHAR(100),
    notes           VARCHAR(500),
    paid_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by      BIGINT REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_cp_customer ON customer_payments(customer_id);
CREATE INDEX idx_cp_sale     ON customer_payments(sale_id);
