-- V25__accounting_core.sql
-- Algerian Accounting System (Système Comptable Financier - SCF) for LibrairiePro

-- 1. Chart of Accounts (دليل الحسابات الجزائري)
CREATE TABLE IF NOT EXISTS chart_of_accounts (
    id                   BIGSERIAL PRIMARY KEY,
    account_code         VARCHAR(20) NOT NULL UNIQUE,
    name_ar              VARCHAR(200) NOT NULL,
    name_fr              VARCHAR(200) NOT NULL,
    account_class        INT NOT NULL, -- 1 to 7 (SCF Classes)
    parent_code          VARCHAR(20),
    normal_balance       VARCHAR(10) NOT NULL DEFAULT 'DEBIT', -- 'DEBIT' or 'CREDIT'
    allow_reconciliation BOOLEAN NOT NULL DEFAULT FALSE,
    is_active            BOOLEAN NOT NULL DEFAULT TRUE,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coa_code ON chart_of_accounts(account_code);
CREATE INDEX IF NOT EXISTS idx_coa_class ON chart_of_accounts(account_class);
CREATE INDEX IF NOT EXISTS idx_coa_active ON chart_of_accounts(is_active);

-- Seed Algerian SCF Accounts for Bookstore & Multi-services
INSERT INTO chart_of_accounts (account_code, name_ar, name_fr, account_class, normal_balance, allow_reconciliation) VALUES
    -- Class 1: Capitaux
    ('101000', 'رأس مال المؤسسة', 'Capital de l''entreprise', 1, 'CREDIT', FALSE),
    ('120000', 'نتيجة الدورة المالية (ربح)', 'Résultat de l''exercice (Bénéfice)', 1, 'CREDIT', FALSE),
    ('129000', 'نتيجة الدورة المالية (خسارة)', 'Résultat de l''exercice (Perte)', 1, 'DEBIT', FALSE),

    -- Class 2: Immobilisations
    ('218200', 'معدات الإعلام الآلي والطابعات', 'Matériel informatique et imprimantes', 2, 'DEBIT', FALSE),
    ('218300', 'آلات النسخ والطباعة والتجليد', 'Photocopieurs et matériel de reliure', 2, 'DEBIT', FALSE),
    ('218400', 'أثاث وتجهيزات المكتب والمحل', 'Mobilier de bureau et étagères', 2, 'DEBIT', FALSE),
    ('281820', 'اهتلاك معدات الإعلام الآلي', 'Amortissement matériel informatique', 2, 'CREDIT', FALSE),
    ('281830', 'اهتلاك آلات النسخ والطباعة', 'Amortissement matériel de photocopie', 2, 'CREDIT', FALSE),

    -- Class 3: Stocks
    ('301000', 'مخزون الكتب والمراجع', 'Stocks de livres et manuels', 3, 'DEBIT', TRUE),
    ('302000', 'مخزون الأدوات المدرسية والقرطاسية', 'Stocks de fournitures et papeterie', 3, 'DEBIT', TRUE),
    ('322000', 'مخزون لوازم الطباعة والورق', 'Consommables d''impression et papier', 3, 'DEBIT', TRUE),
    ('380000', 'مشتريات البضائع المخزنة (وسيط)', 'Achats de marchandises stockées', 3, 'DEBIT', TRUE),

    -- Class 4: Tiers (Clients, Fournisseurs, Taxes)
    ('401000', 'الموردون (بضائع وخدمات)', 'Fournisseurs de stocks et services', 4, 'CREDIT', TRUE),
    ('411000', 'الزبائن والعملاء', 'Clients', 4, 'DEBIT', TRUE),
    ('419000', 'الزبائن الدائنون والتسبيقات', 'Clients créditeurs et avances', 4, 'CREDIT', TRUE),
    ('421000', 'المستخدمون - الأجور المستحقة', 'Personnel - Rémunérations dues', 4, 'CREDIT', TRUE),
    ('444000', 'الدولة - الضرائب والرسوم / IFU', 'Etat - Impôts et taxes / IFU', 4, 'CREDIT', TRUE),
    ('445600', 'الرسم على القيمة المضافة المسترجع', 'TVA déductible sur achats', 4, 'DEBIT', TRUE),
    ('445700', 'الرسم على القيمة المضافة المحصل', 'TVA collectée sur ventes', 4, 'CREDIT', TRUE),

    -- Class 5: Financiers & Trésorerie
    ('512000', 'البنك (حساب جاري)', 'Banque (Compte courant)', 5, 'DEBIT', TRUE),
    ('531000', 'الصندوق الرئيسي', 'Caisse principale', 5, 'DEBIT', TRUE),
    ('531100', 'صندوق نقطة البيع (POS)', 'Caisse POS', 5, 'DEBIT', TRUE),
    ('581000', 'التحويلات المالية الداخلية', 'Virements internes', 5, 'DEBIT', TRUE),

    -- Class 6: Charges
    ('600100', 'مشتريات الكتب المباعة (تكلفة المبيعات)', 'Achats vendus de livres', 6, 'DEBIT', FALSE),
    ('600200', 'مشتريات القرطاسية المباعة (تكلفة المبيعات)', 'Achats vendus de papeterie', 6, 'DEBIT', FALSE),
    ('602000', 'مستهلكات الطباعة والتصوير المستعملة', 'Consommables utilisés (Papier, Toner)', 6, 'DEBIT', FALSE),
    ('613000', 'إيجار المحل التجاري', 'Locations immobilières', 6, 'DEBIT', FALSE),
    ('615000', 'الصيانة والإصلاحات للعتاد', 'Entretien et réparations du matériel', 6, 'DEBIT', FALSE),
    ('626000', 'مصاريف الاتصالات والإنترنت', 'Frais de télécommunications', 6, 'DEBIT', FALSE),
    ('627000', 'العمولات والمصاريف المصرفية', 'Services bancaires et assimilés', 6, 'DEBIT', FALSE),
    ('635000', 'الرسوم والضرائب التشغيلية', 'Impôts, taxes et versements assimilés', 6, 'DEBIT', FALSE),
    ('641000', 'أجور ورواتب المستخدمين', 'Rémunérations du personnel', 6, 'DEBIT', FALSE),
    ('681000', 'مخصصات الاهتلاكات والمؤونات', 'Dotations aux amortissements', 6, 'DEBIT', FALSE),

    -- Class 7: Produits
    ('700100', 'مبيعات الكتب والمراجع', 'Ventes de livres et manuels', 7, 'CREDIT', FALSE),
    ('700200', 'مبيعات القرطاسية والأدوات', 'Ventes de fournitures et papeterie', 7, 'CREDIT', FALSE),
    ('704100', 'خدمات النسخ والتصوير (فوتوكوبي)', 'Prestations de photocopie', 7, 'CREDIT', FALSE),
    ('704200', 'خدمات الطباعة والمسح الضوئي', 'Prestations d''impression et scan', 7, 'CREDIT', FALSE),
    ('704300', 'خدمات التجليد والتغليف والتنسيق', 'Prestations de reliure et finition', 7, 'CREDIT', FALSE),
    ('709000', 'التخفيضات والخصومات الممنوحة للزبائن', 'Rabais, remises et ristournes accordés', 7, 'DEBIT', FALSE),
    ('758000', 'إيرادات تسيير جارية أخرى', 'Autres produits de gestion courante', 7, 'CREDIT', FALSE)
ON CONFLICT (account_code) DO NOTHING;

-- 2. Fiscal Years (السنوات المالية)
CREATE TABLE IF NOT EXISTS fiscal_years (
    id                BIGSERIAL PRIMARY KEY,
    name              VARCHAR(50) NOT NULL UNIQUE,
    start_date        DATE NOT NULL,
    end_date          DATE NOT NULL,
    is_closed         BOOLEAN NOT NULL DEFAULT FALSE,
    closed_at         TIMESTAMPTZ,
    closed_by         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Accounting Periods (الفترات المحاسبية الشهرية)
CREATE TABLE IF NOT EXISTS accounting_periods (
    id                BIGSERIAL PRIMARY KEY,
    fiscal_year_id    BIGINT NOT NULL REFERENCES fiscal_years(id) ON DELETE CASCADE,
    period_number     INT NOT NULL, -- 1 to 12
    name              VARCHAR(50) NOT NULL,
    start_date        DATE NOT NULL,
    end_date          DATE NOT NULL,
    is_closed         BOOLEAN NOT NULL DEFAULT FALSE,
    closed_at         TIMESTAMPTZ,
    closed_by         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE (fiscal_year_id, period_number)
);

-- Seed current fiscal year (2026) and its 12 periods if none exist
DO $$
DECLARE
    fy_id BIGINT;
    m INT;
    m_start DATE;
    m_end DATE;
    m_name VARCHAR(50);
    months_ar TEXT[] := ARRAY['يناير', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
BEGIN
    IF NOT EXISTS (SELECT 1 FROM fiscal_years WHERE name = 'السنة المالية 2026') THEN
        INSERT INTO fiscal_years (name, start_date, end_date, is_closed)
        VALUES ('السنة المالية 2026', '2026-01-01', '2026-12-31', FALSE)
        RETURNING id INTO fy_id;

        FOR m IN 1..12 LOOP
            m_start := make_date(2026, m, 1);
            m_end := (m_start + INTERVAL '1 month - 1 day')::DATE;
            m_name := months_ar[m] || ' 2026';

            INSERT INTO accounting_periods (fiscal_year_id, period_number, name, start_date, end_date, is_closed)
            VALUES (fy_id, m, m_name, m_start, m_end, FALSE);
        END LOOP;
    END IF;
END $$;

-- 4. Journal Entries (دفتر القيود اليومية المزدوجة)
CREATE TABLE IF NOT EXISTS journal_entries (
    id                BIGSERIAL PRIMARY KEY,
    entry_number      VARCHAR(40) NOT NULL UNIQUE,
    entry_date        DATE NOT NULL,
    fiscal_year_id    BIGINT REFERENCES fiscal_years(id) ON DELETE RESTRICT,
    period_id         BIGINT REFERENCES accounting_periods(id) ON DELETE RESTRICT,
    entry_type        VARCHAR(30) NOT NULL, -- 'SALE', 'PURCHASE', 'PAYMENT', 'RECEIPT', 'EXPENSE', 'RETURN', 'MANUAL', 'CLOSING'
    source_document   VARCHAR(50),          -- e.g. 'S-20261014-0001' or 'PO-20261014-0001'
    description       VARCHAR(500) NOT NULL,
    total_debit       NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_credit      NUMERIC(14,2) NOT NULL DEFAULT 0,
    status            VARCHAR(20) NOT NULL DEFAULT 'POSTED', -- 'DRAFT', 'POSTED', 'REVERSED'
    created_by        BIGINT REFERENCES users(id) ON DELETE SET NULL,
    posted_by         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    posted_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reversed_entry_id BIGINT REFERENCES journal_entries(id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_balanced_entry CHECK (total_debit = total_credit)
);

CREATE INDEX IF NOT EXISTS idx_je_number ON journal_entries(entry_number);
CREATE INDEX IF NOT EXISTS idx_je_date ON journal_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_je_type ON journal_entries(entry_type);
CREATE INDEX IF NOT EXISTS idx_je_source ON journal_entries(source_document);
CREATE INDEX IF NOT EXISTS idx_je_status ON journal_entries(status);

-- Sequence for Journal Entry numbers
CREATE SEQUENCE IF NOT EXISTS journal_entry_seq START 1;

-- 5. Journal Entry Lines (سطور القيد)
CREATE TABLE IF NOT EXISTS journal_entry_lines (
    id                BIGSERIAL PRIMARY KEY,
    journal_entry_id  BIGINT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_code      VARCHAR(20) NOT NULL REFERENCES chart_of_accounts(account_code) ON DELETE RESTRICT,
    line_number       INT NOT NULL,
    description       VARCHAR(300),
    debit_amount      NUMERIC(14,2) NOT NULL DEFAULT 0,
    credit_amount     NUMERIC(14,2) NOT NULL DEFAULT 0,
    customer_id       BIGINT REFERENCES customers(id) ON DELETE SET NULL,
    supplier_id       BIGINT REFERENCES suppliers(id) ON DELETE SET NULL,
    CONSTRAINT chk_line_amount CHECK (
        (debit_amount > 0 AND credit_amount = 0) OR 
        (credit_amount > 0 AND debit_amount = 0)
    )
);

CREATE INDEX IF NOT EXISTS idx_jel_entry ON journal_entry_lines(journal_entry_id);
CREATE INDEX IF NOT EXISTS idx_jel_account ON journal_entry_lines(account_code);
CREATE INDEX IF NOT EXISTS idx_jel_customer ON journal_entry_lines(customer_id);
CREATE INDEX IF NOT EXISTS idx_jel_supplier ON journal_entry_lines(supplier_id);

-- 6. Accounting Settings / Default Mappings (ربط العمليات بالحسابات)
CREATE TABLE IF NOT EXISTS accounting_settings (
    id             BIGSERIAL PRIMARY KEY,
    setting_key    VARCHAR(100) NOT NULL UNIQUE,
    setting_value  VARCHAR(500) NOT NULL,
    description    VARCHAR(255),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO accounting_settings (setting_key, setting_value, description) VALUES
    ('account.sales.default',      '700200', 'حساب مبيعات القرطاسية والأدوات الافتراضي'),
    ('account.sales.books',        '700100', 'حساب مبيعات الكتب والمراجع'),
    ('account.sales.services',     '704100', 'حساب إيرادات خدمات الطباعة والتصوير'),
    ('account.discount.granted',   '709000', 'حساب الخصومات والتخفيضات الممنوحة'),
    ('account.cogs.default',       '600200', 'حساب تكلفة البضاعة المباعة (القرطاسية)'),
    ('account.cogs.books',         '600100', 'حساب تكلفة البضاعة المباعة (الكتب)'),
    ('account.inventory.default',  '302000', 'حساب مخزون القرطاسية والأدوات'),
    ('account.inventory.books',    '301000', 'حساب مخزون الكتب والمراجع'),
    ('account.purchases.default',  '380000', 'حساب مشتريات البضائع المخزنة الوسيط'),
    ('account.customer.default',   '411000', 'حساب الزبائن والعملاء'),
    ('account.supplier.default',   '401000', 'حساب الموردين'),
    ('account.cash.default',       '531100', 'حساب صندوق نقطة البيع'),
    ('account.bank.default',       '512000', 'حساب البنك الرئيسي'),
    ('account.vat.collected',      '445700', 'حساب رسم القيمة المضافة المحصل على المبيعات'),
    ('account.vat.deductible',     '445600', 'حساب رسم القيمة المضافة المسترجع على المشتريات'),
    ('accounting.auto_post',       'true',   'تفعيل الترحيل المحاسبي الآلي عند إنشاء الفواتير')
ON CONFLICT (setting_key) DO NOTHING;

-- 7. Non-breaking tracking columns on existing operational tables
ALTER TABLE sales 
    ADD COLUMN IF NOT EXISTS accounting_posted BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS journal_entry_id BIGINT REFERENCES journal_entries(id) ON DELETE SET NULL;

ALTER TABLE purchase_orders 
    ADD COLUMN IF NOT EXISTS accounting_posted BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS journal_entry_id BIGINT REFERENCES journal_entries(id) ON DELETE SET NULL;

ALTER TABLE sale_returns 
    ADD COLUMN IF NOT EXISTS accounting_posted BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS journal_entry_id BIGINT REFERENCES journal_entries(id) ON DELETE SET NULL;

ALTER TABLE purchase_returns 
    ADD COLUMN IF NOT EXISTS accounting_posted BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS journal_entry_id BIGINT REFERENCES journal_entries(id) ON DELETE SET NULL;

ALTER TABLE customer_payments 
    ADD COLUMN IF NOT EXISTS journal_entry_id BIGINT REFERENCES journal_entries(id) ON DELETE SET NULL;

ALTER TABLE supplier_payments 
    ADD COLUMN IF NOT EXISTS journal_entry_id BIGINT REFERENCES journal_entries(id) ON DELETE SET NULL;
