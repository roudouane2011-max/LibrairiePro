-- V3__categories.sql
-- Product categories - hierarchical (parent/child)

CREATE TABLE categories (
    id           BIGSERIAL PRIMARY KEY,
    name         VARCHAR(100) NOT NULL,
    name_ar      VARCHAR(100),
    code         VARCHAR(30) UNIQUE,
    description  VARCHAR(500),
    parent_id    BIGINT REFERENCES categories(id) ON DELETE SET NULL,
    sort_order   INT NOT NULL DEFAULT 0,
    active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_categories_parent ON categories(parent_id);
CREATE INDEX idx_categories_active ON categories(active);
CREATE INDEX idx_categories_name   ON categories(name);

-- Seed: المكتبة / قرطاسية / خدمات
INSERT INTO categories (name, name_ar, code, sort_order) VALUES
    ('Books',           'كتب',            'BOOKS',    10),
    ('Stationery',      'قرطاسية',        'STAT',     20),
    ('School Supplies', 'أدوات مدرسية',   'SCHOOL',   30),
    ('Printing',        'طباعة',          'PRINT',    40),
    ('Copy Center',     'مركز نسخ',       'COPY',     50);
