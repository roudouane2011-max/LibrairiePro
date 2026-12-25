-- V16__sample_data.sql
-- Demo data for books/stationery shop

-- Sample categories (children, school, novel, religious)
INSERT INTO categories (name, name_ar, code, parent_id, sort_order)
SELECT 'Children Books', 'كتب الأطفال', 'CAT-CHILD',
       (SELECT id FROM categories WHERE code = 'BOOKS'), 10
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'CAT-CHILD');

INSERT INTO categories (name, name_ar, code, parent_id, sort_order)
SELECT 'School Books', 'الكتب المدرسية', 'CAT-SCHOOL',
       (SELECT id FROM categories WHERE code = 'BOOKS'), 20
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'CAT-SCHOOL');

INSERT INTO categories (name, name_ar, code, parent_id, sort_order)
SELECT 'Novels', 'روايات', 'CAT-NOVEL',
       (SELECT id FROM categories WHERE code = 'BOOKS'), 30
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'CAT-NOVEL');

INSERT INTO categories (name, name_ar, code, parent_id, sort_order)
SELECT 'Notebooks', 'كراسات', 'CAT-NOTE',
       (SELECT id FROM categories WHERE code = 'STAT'), 10
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'CAT-NOTE');

INSERT INTO categories (name, name_ar, code, parent_id, sort_order)
SELECT 'Pens & Pencils', 'أقلام', 'CAT-PEN',
       (SELECT id FROM categories WHERE code = 'STAT'), 20
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'CAT-PEN');

-- Sample brands
INSERT INTO brands (name, name_ar, code, country) VALUES
    ('Bic', 'بيك', 'BIC', 'France'),
    ('Casio', 'كاسيو', 'CASIO', 'Japan'),
    ('Maped', 'مابيد', 'MAPED', 'France'),
    ('Hachette', 'أشيت', 'HACHETTE', 'France'),
    ('Dar El Shorouk', 'دار الشروق', 'SHOROUK', 'Egypt')
ON CONFLICT (code) DO NOTHING;

-- Sample customers
INSERT INTO customers (code, name, name_ar, phone, city, customer_type, credit_limit) VALUES
    ('C-001', 'Ahmed Benali',  'أحمد بن علي',   '0550112233', 'Algiers', 'RETAIL',    0),
    ('C-002', 'Fatima Zohra',  'فاطمة الزهراء', '0661223344', 'Oran',    'RETAIL',    0),
    ('C-003', 'School Al-Nour','مدرسة النور',   '021556677',  'Algiers', 'WHOLESALE', 50000),
    ('C-004', 'VIP Client',    'عميل مميز',     '0770889900', 'Algiers', 'VIP',       100000)
ON CONFLICT (code) DO NOTHING;

-- Sample suppliers
INSERT INTO suppliers (code, name, name_ar, phone, city) VALUES
    ('S-001', 'Dar El Kitab',  'دار الكتاب',    '021556677', 'Algiers'),
    ('S-002', 'Bic Algeria',   'بيك الجزائر',   '023445566', 'Algiers'),
    ('S-003', 'Hachette Livre','أشيت ليفر',     '+33123456', 'Paris')
ON CONFLICT (code) DO NOTHING;
