-- V30__invoice_templates_and_safe_numbering.sql
-- EL GOLEA DEV: Comprehensive Invoice Templates, Safe Atomic Numbering & Commercial Registers Isolation

-- 1. Create invoice_templates Table
CREATE TABLE invoice_templates (
    id                      BIGSERIAL PRIMARY KEY,
    code                    VARCHAR(50) NOT NULL UNIQUE,
    name                    VARCHAR(150) NOT NULL,
    paper_size              VARCHAR(20) NOT NULL DEFAULT '80mm', -- '80mm', '58mm', 'A4', 'A5', 'CUSTOM'
    commercial_register_id  BIGINT REFERENCES commercial_registers(id) ON DELETE SET NULL,
    doc_type                VARCHAR(30) NOT NULL DEFAULT 'ALL',   -- 'ALL', 'SALE', 'PROFORMA', 'BL'
    is_active               BOOLEAN NOT NULL DEFAULT TRUE,
    is_default              BOOLEAN NOT NULL DEFAULT FALSE,
    is_system               BOOLEAN NOT NULL DEFAULT FALSE,
    version                 INT NOT NULL DEFAULT 1,
    config_json             TEXT NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_inv_tpl_active ON invoice_templates(is_active);
CREATE INDEX idx_inv_tpl_default ON invoice_templates(is_default);
CREATE INDEX idx_inv_tpl_cr ON invoice_templates(commercial_register_id);

-- 2. Create invoice_sequences Table for Safe Atomic Numbering per Register, DocType, and Year
CREATE TABLE invoice_sequences (
    id                      BIGSERIAL PRIMARY KEY,
    commercial_register_id  BIGINT NOT NULL REFERENCES commercial_registers(id) ON DELETE CASCADE,
    doc_type                VARCHAR(20) NOT NULL, -- 'FV', 'PF', 'BL'
    seq_year                INT NOT NULL,
    last_number             BIGINT NOT NULL DEFAULT 0,
    prefix                  VARCHAR(30) NOT NULL DEFAULT 'R1',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_register_doctype_year UNIQUE (commercial_register_id, doc_type, seq_year)
);

CREATE INDEX idx_inv_seq_lookup ON invoice_sequences(commercial_register_id, doc_type, seq_year);

-- 3. Enhance commercial_registers with Prefix, Printers, Logo, Stamp & Design
ALTER TABLE commercial_registers ADD COLUMN invoice_prefix VARCHAR(20) DEFAULT 'R1';
ALTER TABLE commercial_registers ADD COLUMN default_template_id BIGINT REFERENCES invoice_templates(id) ON DELETE SET NULL;
ALTER TABLE commercial_registers ADD COLUMN logo_url VARCHAR(500);
ALTER TABLE commercial_registers ADD COLUMN stamp_url VARCHAR(500);
ALTER TABLE commercial_registers ADD COLUMN default_thermal_printer VARCHAR(100);
ALTER TABLE commercial_registers ADD COLUMN default_a4_printer VARCHAR(100);
ALTER TABLE commercial_registers ADD COLUMN bank_details TEXT;
ALTER TABLE commercial_registers ADD COLUMN design_config_json TEXT;

-- Update existing 8 Commercial Registers with unique prefixes R1..R8 and default values
UPDATE commercial_registers SET invoice_prefix = 'R1' WHERE code = 'CR-01';
UPDATE commercial_registers SET invoice_prefix = 'R2' WHERE code = 'CR-02';
UPDATE commercial_registers SET invoice_prefix = 'R3' WHERE code = 'CR-03';
UPDATE commercial_registers SET invoice_prefix = 'R4' WHERE code = 'CR-04';
UPDATE commercial_registers SET invoice_prefix = 'R5' WHERE code = 'CR-05';
UPDATE commercial_registers SET invoice_prefix = 'R6' WHERE code = 'CR-06';
UPDATE commercial_registers SET invoice_prefix = 'R7' WHERE code = 'CR-07';
UPDATE commercial_registers SET invoice_prefix = 'R8' WHERE code = 'CR-08';

-- 4. Enhance sales Table for Document Types, Historical Snapshots, and Cancellation
ALTER TABLE sales ADD COLUMN doc_type VARCHAR(20) NOT NULL DEFAULT 'FV';
ALTER TABLE sales ADD COLUMN template_id BIGINT REFERENCES invoice_templates(id) ON DELETE SET NULL;
ALTER TABLE sales ADD COLUMN template_version INT DEFAULT 1;
ALTER TABLE sales ADD COLUMN register_snapshot TEXT;
ALTER TABLE sales ADD COLUMN template_snapshot TEXT;
ALTER TABLE sales ADD COLUMN customer_snapshot TEXT;
ALTER TABLE sales ADD COLUMN is_canceled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE sales ADD COLUMN canceled_at TIMESTAMPTZ;
ALTER TABLE sales ADD COLUMN canceled_by BIGINT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE sales ADD COLUMN cancel_reason VARCHAR(500);

CREATE INDEX idx_sales_doctype ON sales(doc_type);
CREATE INDEX idx_sales_canceled ON sales(is_canceled);

-- 5. Seed Core Standard Invoice Templates (Default Configurations)
INSERT INTO invoice_templates (code, name, paper_size, doc_type, is_active, is_default, is_system, version, config_json)
VALUES
(
    'THERMAL_80MM_STANDARD',
    'قالب الإيصال الحراري القياسي (80 مم)',
    '80mm',
    'ALL',
    TRUE,
    TRUE,
    TRUE,
    1,
    '{"paperSize":"80mm","fontFamily":"Tajawal","fontSize":12,"headerFontSize":15,"density":"normal","lineHeight":1.3,"accentColor":"#000000","backgroundColor":"#ffffff","showLogo":true,"logoPosition":"center","logoWidth":140,"showStoreName":true,"showLegalDetails":true,"showAddress":true,"showPhone":true,"showDocTitle":true,"showDocNumber":true,"showDate":true,"showTime":true,"showCustomer":true,"showSubtotal":true,"showDiscount":true,"showTax":true,"showGrandTotal":true,"showPaidChange":true,"showTafqeet":true,"showNotes":true,"showBankDetails":false,"showStamp":false,"showQr":true,"showFooter":true,"footerMessage":"شكراً لزيارتكم ونتمنى رؤيتكم مجدداً!","watermark":{"enabled":false,"opacity":0.05,"size":200},"columns":{"sku":false,"name":true,"qty":true,"unitPrice":true,"discount":false,"tax":false,"total":true}}'
),
(
    'THERMAL_58MM_COMPACT',
    'قالب الإيصال الحراري المدمج (58 مم)',
    '58mm',
    'ALL',
    TRUE,
    FALSE,
    TRUE,
    1,
    '{"paperSize":"58mm","fontFamily":"Tajawal","fontSize":10,"headerFontSize":13,"density":"compact","lineHeight":1.2,"accentColor":"#000000","backgroundColor":"#ffffff","showLogo":true,"logoPosition":"center","logoWidth":110,"showStoreName":true,"showLegalDetails":true,"showAddress":true,"showPhone":true,"showDocTitle":true,"showDocNumber":true,"showDate":true,"showTime":false,"showCustomer":true,"showSubtotal":false,"showDiscount":true,"showTax":false,"showGrandTotal":true,"showPaidChange":true,"showTafqeet":false,"showNotes":false,"showBankDetails":false,"showStamp":false,"showQr":true,"showFooter":true,"footerMessage":"شكراً لزيارتكم!","watermark":{"enabled":false,"opacity":0.05,"size":150},"columns":{"sku":false,"name":true,"qty":true,"unitPrice":true,"discount":false,"tax":false,"total":true}}'
),
(
    'MODERN_A4',
    'القالب العصري A4 (فواتير الشركات والإدارات)',
    'A4',
    'SALE',
    TRUE,
    FALSE,
    TRUE,
    1,
    '{"paperSize":"A4","fontFamily":"Tajawal","fontSize":12,"headerFontSize":20,"density":"normal","lineHeight":1.5,"accentColor":"#1e40af","backgroundColor":"#ffffff","showLogo":true,"logoPosition":"right","logoWidth":180,"showStoreName":true,"showLegalDetails":true,"showAddress":true,"showPhone":true,"showDocTitle":true,"showDocNumber":true,"showDate":true,"showTime":true,"showCustomer":true,"showSubtotal":true,"showDiscount":true,"showTax":true,"showGrandTotal":true,"showPaidChange":true,"showTafqeet":true,"showNotes":true,"showBankDetails":true,"showStamp":true,"showQr":true,"showFooter":true,"footerMessage":"فاتورة محررة بالدينار الجزائري - شكراً لتعاملكم مع مؤسستنا","watermark":{"enabled":true,"opacity":0.05,"size":380,"imageUrl":"/assets/img/logo.png","position":"center"},"columns":{"sku":true,"name":true,"qty":true,"unitPrice":true,"discount":true,"tax":true,"total":true}}'
),
(
    'CLASSIC_A4',
    'القالب الكلاسيكي الرسمي A4',
    'A4',
    'ALL',
    TRUE,
    FALSE,
    TRUE,
    1,
    '{"paperSize":"A4","fontFamily":"Cairo","fontSize":11,"headerFontSize":18,"density":"normal","lineHeight":1.4,"accentColor":"#334155","backgroundColor":"#ffffff","showLogo":true,"logoPosition":"right","logoWidth":160,"showStoreName":true,"showLegalDetails":true,"showAddress":true,"showPhone":true,"showDocTitle":true,"showDocNumber":true,"showDate":true,"showTime":true,"showCustomer":true,"showSubtotal":true,"showDiscount":true,"showTax":true,"showGrandTotal":true,"showPaidChange":true,"showTafqeet":true,"showNotes":true,"showBankDetails":true,"showStamp":true,"showQr":true,"showFooter":true,"footerMessage":"وثيقة تجارية رسمية صادرة وفق القوانين والأنظمة المعمول بها","watermark":{"enabled":true,"opacity":0.04,"size":350,"imageUrl":"/assets/img/logo.png","position":"center"},"columns":{"sku":true,"name":true,"qty":true,"unitPrice":true,"discount":true,"tax":true,"total":true}}'
),
(
    'PROFORMA_A4',
    'قالب الفاتورة الشكلية (Facture Proforma A4)',
    'A4',
    'PROFORMA',
    TRUE,
    FALSE,
    TRUE,
    1,
    '{"paperSize":"A4","fontFamily":"Tajawal","fontSize":12,"headerFontSize":20,"density":"normal","lineHeight":1.5,"accentColor":"#0d9488","backgroundColor":"#ffffff","showLogo":true,"logoPosition":"right","logoWidth":180,"showStoreName":true,"showLegalDetails":true,"showAddress":true,"showPhone":true,"showDocTitle":true,"showDocNumber":true,"showDate":true,"showTime":false,"showCustomer":true,"showSubtotal":true,"showDiscount":true,"showTax":true,"showGrandTotal":true,"showPaidChange":false,"showTafqeet":true,"showNotes":true,"showBankDetails":true,"showStamp":true,"showQr":true,"showFooter":true,"footerMessage":"هذا العرض صالح لمدة 15 يوماً من تاريخ إصداره","watermark":{"enabled":true,"opacity":0.05,"size":380,"imageUrl":"/assets/img/logo.png","position":"center"},"columns":{"sku":true,"name":true,"qty":true,"unitPrice":true,"discount":true,"tax":true,"total":true}}'
);
