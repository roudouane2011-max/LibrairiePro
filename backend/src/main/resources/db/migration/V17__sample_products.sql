-- V17__sample_products.sql
-- Sample products for a bookstore

-- Helper: get IDs
-- Category IDs: BOOKS, STAT, SCHOOL, PRINT, COPY, CAT-CHILD, CAT-SCHOOL, CAT-NOVEL, CAT-NOTE, CAT-PEN
-- Brand IDs: BIC, CASIO, MAPED, HACHETTE, SHOROUK
-- Unit IDs: PCS, BOX, PACK, KG, G, L, ML, M, CM

INSERT INTO products (sku, barcode, name, name_ar, category_id, brand_id, unit_id,
                       cost_price, sale_price, wholesale_price, tax_rate,
                       track_stock, min_stock, current_stock, isbn, author, publisher,
                       language, pages, publication_year, active)
VALUES
    ('BK-001', '9782070413119', 'Le Petit Prince', 'الأمير الصغير',
        (SELECT id FROM categories WHERE code = 'CAT-CHILD'),
        (SELECT id FROM brands WHERE code = 'HACHETTE'),
        (SELECT id FROM units WHERE code = 'PCS'),
        500, 800, 700, 0, true, 5, 20,
        '9782070413119', 'Antoine de Saint-Exupéry', 'Gallimard',
        'FR', 96, 1943, true),

    ('BK-002', '9782070360024', 'L''Étranger', 'الغريب',
        (SELECT id FROM categories WHERE code = 'CAT-NOVEL'),
        (SELECT id FROM brands WHERE code = 'HACHETTE'),
        (SELECT id FROM units WHERE code = 'PCS'),
        600, 950, 850, 0, true, 3, 12,
        '9782070360024', 'Albert Camus', 'Gallimard',
        'FR', 184, 1942, true),

    ('BK-003', NULL, 'Math 3AS Textbook', 'كتاب الرياضيات 3 ثانوي',
        (SELECT id FROM categories WHERE code = 'CAT-SCHOOL'),
        NULL,
        (SELECT id FROM units WHERE code = 'PCS'),
        350, 600, 550, 0, true, 10, 50,
        NULL, 'Ministry of Education', 'ONPS',
        'AR', 320, 2024, true),

    ('BK-004', '9789770935014', 'Awlad Haretna', 'أولاد حارتنا',
        (SELECT id FROM categories WHERE code = 'CAT-NOVEL'),
        (SELECT id FROM brands WHERE code = 'SHOROUK'),
        (SELECT id FROM units WHERE code = 'PCS'),
        550, 900, 800, 0, true, 3, 8,
        '9789770935014', 'Naguib Mahfouz', 'Dar El Shorouk',
        'AR', 552, 1959, true),

    ('ST-001', '3006123456789', 'Bic Ballpoint Blue', 'قلم حبر أزرق بيك',
        (SELECT id FROM categories WHERE code = 'CAT-PEN'),
        (SELECT id FROM brands WHERE code = 'BIC'),
        (SELECT id FROM units WHERE code = 'PCS'),
        20, 40, 30, 0, true, 50, 500,
        NULL, NULL, 'Bic', NULL, NULL, NULL, true),

    ('ST-002', NULL, 'Bic Ballpoint Black', 'قلم حبر أسود بيك',
        (SELECT id FROM categories WHERE code = 'CAT-PEN'),
        (SELECT id FROM brands WHERE code = 'BIC'),
        (SELECT id FROM units WHERE code = 'PCS'),
        20, 40, 30, 0, true, 50, 450,
        NULL, NULL, 'Bic', NULL, NULL, NULL, true),

    ('ST-003', NULL, 'Notebook 200 pages A4', 'كراسة 200 صفحة A4',
        (SELECT id FROM categories WHERE code = 'CAT-NOTE'),
        (SELECT id FROM brands WHERE code = 'MAPED'),
        (SELECT id FROM units WHERE code = 'PCS'),
        80, 150, 120, 0, true, 30, 300,
        NULL, NULL, 'Maped', NULL, NULL, NULL, true),

    ('ST-004', NULL, 'Pencil HB', 'قلم رصاص HB',
        (SELECT id FROM categories WHERE code = 'CAT-PEN'),
        (SELECT id FROM brands WHERE code = 'MAPED'),
        (SELECT id FROM units WHERE code = 'PCS'),
        15, 30, 20, 0, true, 100, 800,
        NULL, NULL, 'Maped', NULL, NULL, NULL, true),

    ('ST-005', NULL, 'Eraser White', 'ممحاة بيضاء',
        (SELECT id FROM categories WHERE code = 'CAT-PEN'),
        (SELECT id FROM brands WHERE code = 'MAPED'),
        (SELECT id FROM units WHERE code = 'PCS'),
        10, 25, 18, 0, true, 100, 600,
        NULL, NULL, 'Maped', NULL, NULL, NULL, true),

    ('ST-006', NULL, 'Ruler 30cm', 'مسطرة 30 سم',
        (SELECT id FROM categories WHERE code = 'CAT-PEN'),
        (SELECT id FROM brands WHERE code = 'MAPED'),
        (SELECT id FROM units WHERE code = 'PCS'),
        25, 50, 40, 0, true, 50, 200,
        NULL, NULL, 'Maped', NULL, NULL, NULL, true),

    ('ST-007', NULL, 'Calculator FX-82MS', 'آلة حاسبة FX-82MS',
        (SELECT id FROM categories WHERE code = 'SCHOOL'),
        (SELECT id FROM brands WHERE code = 'CASIO'),
        (SELECT id FROM units WHERE code = 'PCS'),
        1200, 1800, 1600, 0, true, 5, 25,
        NULL, NULL, 'Casio', NULL, NULL, NULL, true),

    ('ST-008', NULL, 'A4 Paper Ream 500', 'رزمة ورق A4 500',
        (SELECT id FROM categories WHERE code = 'STAT'),
        NULL,
        (SELECT id FROM units WHERE code = 'PACK'),
        700, 1000, 900, 0, true, 20, 100,
        NULL, NULL, NULL, NULL, NULL, NULL, true)
ON CONFLICT (sku) DO NOTHING;
