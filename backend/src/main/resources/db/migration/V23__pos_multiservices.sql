CREATE TABLE IF NOT EXISTS pos_services (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(150) NOT NULL,
    name_fr VARCHAR(150),
    category VARCHAR(50) NOT NULL DEFAULT 'OTHER',
    price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    cost_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    unit_name VARCHAR(50) NOT NULL DEFAULT 'صفحة',
    icon VARCHAR(50) DEFAULT '📄',
    color VARCHAR(20) DEFAULT '#2563eb',
    sort_order INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pos_services_active ON pos_services(active);
CREATE INDEX IF NOT EXISTS idx_pos_services_category ON pos_services(category);

-- Default multiservices for Algerian bookstores & cyber services
INSERT INTO pos_services (code, name, name_fr, category, price, cost_price, unit_name, icon, color, sort_order, active)
VALUES
    ('PHOTOCOPY_BW_A4', 'فوتوكوبي A4 عادي (أبيض وأسود)', 'Photocopie A4 N&B', 'PHOTOCOPY', 5.00, 1.50, 'صفحة', '📄', '#3b82f6', 1, TRUE),
    ('PHOTOCOPY_BW_RECTOVERSO', 'فوتوكوبي A4 وجهين (Recto-Verso)', 'Photocopie Recto-Verso', 'PHOTOCOPY', 8.00, 2.50, 'ورقة', '📑', '#2563eb', 2, TRUE),
    ('PRINT_BW_A4', 'طباعة مستندات أبيض وأسود A4', 'Impression Document N&B', 'PRINTING', 10.00, 2.00, 'صفحة', '🖨️', '#0284c7', 3, TRUE),
    ('PRINT_COLOR_A4', 'طباعة ملونة A4', 'Impression Couleur A4', 'PRINTING', 25.00, 8.00, 'صفحة', '🎨', '#8b5cf6', 4, TRUE),
    ('PRINT_PHOTO_A4', 'طباعة صور / ورق مقوى A4', 'Impression Photo / Papier Glacé', 'PRINTING', 50.00, 15.00, 'ورقة', '🖼️', '#ec4899', 5, TRUE),
    ('RESEARCH_STUDENT', 'بحث علمي ومدرسي مع التنسيق', 'Recherche Scientifique & Scolaire', 'RESEARCH', 30.00, 5.00, 'صفحة', '🔬', '#10b981', 6, TRUE),
    ('THESIS_FORMATTING', 'كتابة وتنسيق مذكرة / تقرير', 'Saisie & Mise en page Mémoire', 'RESEARCH', 40.00, 5.00, 'صفحة', '📑', '#059669', 7, TRUE),
    ('SCAN_DOCUMENT', 'مسح ضوئي (سكان) للوثائق', 'Scanner Document / Photo', 'SCAN', 15.00, 1.00, 'وثيقة', '📷', '#f59e0b', 8, TRUE),
    ('LAMINATION_A4', 'تغليف حراري بلاستيكي A4', 'Plastification A4', 'FINISHING', 50.00, 12.00, 'وثيقة', '🛡️', '#ea580c', 9, TRUE),
    ('SPIRAL_BINDING', 'تجليد حلزوني للبحوث والمذكرات', 'Reliure Spirale', 'FINISHING', 80.00, 25.00, 'نسخة', '📚', '#6366f1', 10, TRUE),
    ('TYPING_ARABIC', 'رقمنة وكتابة نصوص عربية / فرنسية', 'Saisie de textes', 'OTHER', 25.00, 0.00, 'صفحة', '⌨️', '#14b8a6', 11, TRUE),
    ('ONLINE_REGISTRATION', 'تسجيل واستمارة عبر الإنترنت', 'Inscription & Formulaire Web', 'OTHER', 100.00, 0.00, 'عملية', '🌐', '#64748b', 12, TRUE)
ON CONFLICT (code) DO NOTHING;
