-- V8__stock_movements.sql
-- Stock movement history + adjustments

CREATE TABLE stock_movements (
    id              BIGSERIAL PRIMARY KEY,
    product_id      BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    movement_type   VARCHAR(20) NOT NULL,
    quantity        NUMERIC(12,3) NOT NULL,
    stock_before    NUMERIC(12,3) NOT NULL,
    stock_after     NUMERIC(12,3) NOT NULL,
    unit_cost       NUMERIC(12,2) NOT NULL DEFAULT 0,
    reference       VARCHAR(100),
    notes           VARCHAR(500),
    created_by      BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_stock_mov_product ON stock_movements(product_id);
CREATE INDEX idx_stock_mov_type    ON stock_movements(movement_type);
CREATE INDEX idx_stock_mov_created ON stock_movements(created_at);
