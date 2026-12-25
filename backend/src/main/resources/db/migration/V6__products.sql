-- V6__products.sql
-- Products with barcodes, book-specific fields, pricing

CREATE TABLE products (
    id                BIGSERIAL PRIMARY KEY,
    sku               VARCHAR(50)  NOT NULL UNIQUE,
    barcode           VARCHAR(50)  UNIQUE,
    name              VARCHAR(200) NOT NULL,
    name_ar           VARCHAR(200),
    description       VARCHAR(1000),

    category_id       BIGINT REFERENCES categories(id) ON DELETE SET NULL,
    brand_id          BIGINT REFERENCES brands(id)     ON DELETE SET NULL,
    unit_id           BIGINT REFERENCES units(id)      ON DELETE SET NULL,

    -- Pricing
    cost_price        NUMERIC(12,2) NOT NULL DEFAULT 0,
    sale_price        NUMERIC(12,2) NOT NULL DEFAULT 0,
    wholesale_price   NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_rate          NUMERIC(5,2)  NOT NULL DEFAULT 0,

    -- Stock
    track_stock       BOOLEAN NOT NULL DEFAULT TRUE,
    min_stock         NUMERIC(12,3) NOT NULL DEFAULT 0,
    current_stock     NUMERIC(12,3) NOT NULL DEFAULT 0,

    -- Book-specific (optional)
    isbn              VARCHAR(20),
    author            VARCHAR(200),
    publisher         VARCHAR(200),
    language          VARCHAR(20),
    pages             INT,
    publication_year  INT,

    -- Media
    image_url         VARCHAR(500),

    active            BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_name        ON products(name);
CREATE INDEX idx_products_category    ON products(category_id);
CREATE INDEX idx_products_brand       ON products(brand_id);
CREATE INDEX idx_products_active      ON products(active);
CREATE INDEX idx_products_isbn        ON products(isbn);

-- Multiple barcodes per product (EAN, ISBN, internal...)
CREATE TABLE product_barcodes (
    id           BIGSERIAL PRIMARY KEY,
    product_id   BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    barcode      VARCHAR(50) NOT NULL UNIQUE,
    type         VARCHAR(20) NOT NULL DEFAULT 'EAN',
    is_primary   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_product_barcodes_product ON product_barcodes(product_id);
CREATE INDEX idx_product_barcodes_barcode ON product_barcodes(barcode);
