-- V27__commercial_registers_and_posting_guards.sql
-- EL GOLEA DEV: Multi-Commercial-Registers & Posting Integrity Guards

-- 1. Commercial Registers (السجلات التجارية الثمانية)
CREATE TABLE commercial_registers (
    id                      BIGSERIAL PRIMARY KEY,
    code                    VARCHAR(50) NOT NULL UNIQUE,
    trade_name              VARCHAR(250) NOT NULL,
    trade_name_fr           VARCHAR(250),
    rc_number               VARCHAR(100),
    nif_number              VARCHAR(100),
    nis_number              VARCHAR(100),
    ai_number               VARCHAR(100),
    address                 VARCHAR(500),
    city                    VARCHAR(100) DEFAULT 'المنيعة',
    phone                   VARCHAR(50),
    email                   VARCHAR(100),
    activity_description    TEXT,
    tax_regime              VARCHAR(30) NOT NULL DEFAULT 'IFU', -- 'IFU', 'REEL', 'EXEMPT'
    tva_subject             BOOLEAN NOT NULL DEFAULT FALSE,
    default_tva_rate        NUMERIC(5,2) NOT NULL DEFAULT 19.00,
    invoice_header_text     TEXT,
    invoice_footer_text     TEXT,
    is_active               BOOLEAN NOT NULL DEFAULT TRUE,
    is_default              BOOLEAN NOT NULL DEFAULT FALSE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cr_active ON commercial_registers(is_active);
CREATE INDEX idx_cr_default ON commercial_registers(is_default);

-- 2. Seed Initial 8 Commercial Registers for the store owner
INSERT INTO commercial_registers (code, trade_name, trade_name_fr, rc_number, nif_number, nis_number, ai_number, activity_description, tax_regime, tva_subject, default_tva_rate, is_default, address, city, phone)
VALUES
('CR-01', 'مكتبة وقرطاسية LibrairiePro', 'Librairie & Papeterie LibrairiePro', '47/00-1234567A26', '198747010012345', '47012345678', '47019876543', 'بيع الكتب المدرسية والثقافية والأدوات المكتبية والقرطاسية بالتجزئة', 'IFU', FALSE, 0.00, TRUE, 'وسط المدينة، المنيعة', 'المنيعة', '0542562194'),
('CR-02', 'خدمات الطباعة والنسخ والتجليد', 'Photocopie, Tirage & Reliure', '47/00-1234568A26', '198747010012346', '47012345679', '47019876544', 'خدمات السحب والنسخ والطبع المكتبي والتصوير والتجليد', 'IFU', FALSE, 0.00, FALSE, 'وسط المدينة، المنيعة', 'المنيعة', '0542562194'),
('CR-03', 'بيع ولوازم أجهزة الإعلام الآلي', 'Matériel & Consommables Informatiques', '47/00-1234569A26', '198747010012347', '47012345680', '47019876545', 'تجارة أجهزة الكمبيوتر والطابعات ومستلزمات الحبر والإعلام الآلي', 'REEL', TRUE, 19.00, FALSE, 'وسط المدينة، المنيعة', 'المنيعة', '0542562194'),
('CR-04', 'تجارة الأدوات المدرسية والوسائل التعليمية', 'Fournitures Scolaires & Pédagogiques', '47/00-1234570A26', '198747010012348', '47012345681', '47019876546', 'تجارة اللوازم المدرسية والكتب البيداغوجية والألعاب الفكرية بالتجزئة', 'IFU', FALSE, 0.00, FALSE, 'وسط المدينة، المنيعة', 'المنيعة', '0542562194'),
('CR-05', 'خدمات رقمية ومعاملات إلكترونية', 'Cyber & Multiservices Numériques', '47/00-1234571A26', '198747010012349', '47012345682', '47019876547', 'مقاهي الإنترنت، التسجيلات الجامعية، استخراج الوثائق والمعاملات عن بعد', 'IFU', FALSE, 0.00, FALSE, 'وسط المدينة، المنيعة', 'المنيعة', '0542562194'),
('CR-06', 'توزيع ونشر الكتب والمراجع الدينية والعلمية', 'Distribution Livres & Ouvrages Scientifiques', '47/00-1234572A26', '198747010012350', '47012345683', '47019876548', 'بيع وتوزيع المراجع والمصاحف والكتب القانونية والعلمية', 'IFU', FALSE, 0.00, FALSE, 'وسط المدينة، المنيعة', 'المنيعة', '0542562194'),
('CR-07', 'تجارة الورق ومواد التغليف والكرتون بالجملة', 'Commerce de Gros Papeterie & Emballage', '47/00-1234573B26', '198747010012351', '47012345684', '47019876549', 'تجارة الورق والكرتون وأغلفة السلع بالجملة ونصف الجملة', 'REEL', TRUE, 19.00, FALSE, 'المنطقة الحرفية، المنيعة', 'المنيعة', '0542562194'),
('CR-08', 'خدمات الإشهار والدعاية والطباعة الرقمية', 'Publicité, Signalétique & Sérigraphie', '47/00-1234574A26', '198747010012352', '47012345685', '47019876550', 'تصميم وطباعة اللافتات والملصقات الإعلانية وبطاقات العمل والأختام', 'REEL', TRUE, 19.00, FALSE, 'وسط المدينة، المنيعة', 'المنيعة', '0542562194');

-- 3. Link commercial_register_id to Operations & Accounting Tables (NULLABLE for safe historical backward-compatibility)
ALTER TABLE sales ADD COLUMN commercial_register_id BIGINT REFERENCES commercial_registers(id) ON DELETE RESTRICT;
CREATE INDEX idx_sales_cr ON sales(commercial_register_id);

ALTER TABLE purchase_orders ADD COLUMN commercial_register_id BIGINT REFERENCES commercial_registers(id) ON DELETE RESTRICT;
CREATE INDEX idx_po_cr ON purchase_orders(commercial_register_id);

ALTER TABLE sale_returns ADD COLUMN commercial_register_id BIGINT REFERENCES commercial_registers(id) ON DELETE RESTRICT;
CREATE INDEX idx_sr_cr ON sale_returns(commercial_register_id);

ALTER TABLE purchase_returns ADD COLUMN commercial_register_id BIGINT REFERENCES commercial_registers(id) ON DELETE RESTRICT;
CREATE INDEX idx_pr_cr ON purchase_returns(commercial_register_id);

ALTER TABLE customer_payments ADD COLUMN commercial_register_id BIGINT REFERENCES commercial_registers(id) ON DELETE RESTRICT;
CREATE INDEX idx_cp_cr ON customer_payments(commercial_register_id);

ALTER TABLE supplier_payments ADD COLUMN commercial_register_id BIGINT REFERENCES commercial_registers(id) ON DELETE RESTRICT;
CREATE INDEX idx_sp_cr ON supplier_payments(commercial_register_id);

ALTER TABLE journal_entries ADD COLUMN commercial_register_id BIGINT REFERENCES commercial_registers(id) ON DELETE RESTRICT;
CREATE INDEX idx_je_cr ON journal_entries(commercial_register_id);

ALTER TABLE expenses ADD COLUMN commercial_register_id BIGINT REFERENCES commercial_registers(id) ON DELETE RESTRICT;
CREATE INDEX idx_expenses_cr ON expenses(commercial_register_id);

ALTER TABLE cash_sessions ADD COLUMN commercial_register_id BIGINT REFERENCES commercial_registers(id) ON DELETE RESTRICT;
CREATE INDEX idx_cs_cr ON cash_sessions(commercial_register_id);

ALTER TABLE cash_transactions ADD COLUMN commercial_register_id BIGINT REFERENCES commercial_registers(id) ON DELETE RESTRICT;
CREATE INDEX idx_ctx_cr ON cash_transactions(commercial_register_id);

ALTER TABLE cash_accounts ADD COLUMN commercial_register_id BIGINT REFERENCES commercial_registers(id) ON DELETE SET NULL;
CREATE INDEX idx_ca_cr ON cash_accounts(commercial_register_id);

-- 4. Posting Integrity & Idempotency Guards in journal_entries
ALTER TABLE journal_entries ADD COLUMN source_key VARCHAR(100);
CREATE UNIQUE INDEX idx_je_source_key_unique ON journal_entries(source_key) WHERE source_key IS NOT NULL;

ALTER TABLE journal_entries ADD COLUMN is_reversed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE journal_entries ADD COLUMN reversed_by_entry_id BIGINT REFERENCES journal_entries(id);
ALTER TABLE journal_entries ADD COLUMN reversal_reason VARCHAR(500);
ALTER TABLE journal_entries ADD COLUMN reversed_at TIMESTAMPTZ;

-- 5. Audit Log for Historical Data Assignments
CREATE TABLE historical_data_assignments (
    id                      BIGSERIAL PRIMARY KEY,
    entity_type             VARCHAR(50) NOT NULL, -- 'SALE', 'PURCHASE', 'CUSTOMER_PAYMENT', 'SUPPLIER_PAYMENT', 'EXPENSE'
    entity_id               BIGINT NOT NULL,
    entity_reference        VARCHAR(100),
    previous_register_id    BIGINT REFERENCES commercial_registers(id) ON DELETE SET NULL,
    new_register_id         BIGINT NOT NULL REFERENCES commercial_registers(id) ON DELETE RESTRICT,
    assigned_by             BIGINT REFERENCES users(id) ON DELETE SET NULL,
    assigned_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notes                   VARCHAR(500)
);

CREATE INDEX idx_hda_entity ON historical_data_assignments(entity_type, entity_id);
CREATE INDEX idx_hda_register ON historical_data_assignments(new_register_id);
