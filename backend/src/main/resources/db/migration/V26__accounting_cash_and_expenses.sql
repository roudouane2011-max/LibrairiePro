-- V26__accounting_cash_and_expenses.sql
-- Cash Register, Sessions, Treasury, and Operating Expenses for LibrairiePro

-- 1. Cash & Bank Accounts (حسابات الصندوق والخزينة والبنوك)
CREATE TABLE IF NOT EXISTS cash_accounts (
    id                BIGSERIAL PRIMARY KEY,
    name              VARCHAR(100) NOT NULL UNIQUE,
    type              VARCHAR(20) NOT NULL DEFAULT 'CASH', -- 'CASH', 'BANK', 'CCP'
    account_code      VARCHAR(20) NOT NULL REFERENCES chart_of_accounts(account_code) ON DELETE RESTRICT,
    account_number    VARCHAR(50),
    current_balance   NUMERIC(14,2) NOT NULL DEFAULT 0,
    is_active         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO cash_accounts (name, type, account_code, current_balance) VALUES
    ('صندوق نقطة البيع (POS)', 'CASH', '531100', 0),
    ('الصندوق الرئيسي (الخزينة)', 'CASH', '531000', 0),
    ('الحساب البنكي الرئيسي', 'BANK', '512000', 0)
ON CONFLICT (name) DO NOTHING;

-- 2. Cash Sessions (جلسات الصندوق اليومية)
CREATE TABLE IF NOT EXISTS cash_sessions (
    id                BIGSERIAL PRIMARY KEY,
    session_number    VARCHAR(30) NOT NULL UNIQUE,
    cash_account_id   BIGINT NOT NULL REFERENCES cash_accounts(id) ON DELETE RESTRICT,
    user_id           BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    opened_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    opening_balance   NUMERIC(14,2) NOT NULL DEFAULT 0,
    closed_at         TIMESTAMPTZ,
    total_in          NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_out         NUMERIC(14,2) NOT NULL DEFAULT 0,
    expected_balance  NUMERIC(14,2) NOT NULL DEFAULT 0,
    actual_balance    NUMERIC(14,2),
    difference_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    status            VARCHAR(20) NOT NULL DEFAULT 'OPEN', -- 'OPEN', 'CLOSED'
    closing_notes     VARCHAR(500),
    journal_entry_id  BIGINT REFERENCES journal_entries(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_cs_account ON cash_sessions(cash_account_id);
CREATE INDEX IF NOT EXISTS idx_cs_user ON cash_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_cs_status ON cash_sessions(status);

-- 3. Cash Transactions (سندات القبض والصرف وحركات الخزينة)
CREATE TABLE IF NOT EXISTS cash_transactions (
    id                BIGSERIAL PRIMARY KEY,
    tx_number         VARCHAR(30) NOT NULL UNIQUE,
    cash_account_id   BIGINT NOT NULL REFERENCES cash_accounts(id) ON DELETE RESTRICT,
    session_id        BIGINT REFERENCES cash_sessions(id) ON DELETE SET NULL,
    type              VARCHAR(20) NOT NULL, -- 'RECEIPT', 'PAYMENT', 'TRANSFER_IN', 'TRANSFER_OUT', 'ADJUSTMENT'
    amount            NUMERIC(14,2) NOT NULL,
    balance_after     NUMERIC(14,2) NOT NULL,
    source_type       VARCHAR(30), -- 'SALE', 'CUSTOMER_DEBT', 'SUPPLIER_PAYMENT', 'EXPENSE', 'MANUAL'
    source_id         BIGINT,
    reference         VARCHAR(100),
    notes             VARCHAR(500),
    created_by        BIGINT REFERENCES users(id) ON DELETE SET NULL,
    journal_entry_id  BIGINT REFERENCES journal_entries(id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ctx_account ON cash_transactions(cash_account_id);
CREATE INDEX IF NOT EXISTS idx_ctx_session ON cash_transactions(session_id);
CREATE INDEX IF NOT EXISTS idx_ctx_type ON cash_transactions(type);
CREATE INDEX IF NOT EXISTS idx_ctx_created ON cash_transactions(created_at);

-- 4. Operating Expense Categories (تصنيفات المصاريف التشغيلية)
CREATE TABLE IF NOT EXISTS expense_categories (
    id                BIGSERIAL PRIMARY KEY,
    name_ar           VARCHAR(100) NOT NULL UNIQUE,
    name_fr           VARCHAR(100),
    account_code      VARCHAR(20) NOT NULL REFERENCES chart_of_accounts(account_code) ON DELETE RESTRICT,
    is_active         BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO expense_categories (name_ar, name_fr, account_code) VALUES
    ('إيجار المحل التجاري', 'Location immobilière', '613000'),
    ('الصيانة والإصلاحات للعتاد', 'Entretien et réparations', '615000'),
    ('مصاريف الاتصالات والإنترنت', 'Télécommunications & Internet', '626000'),
    ('مستهلكات طباعة (ورق، حبر، لوازم)', 'Consommables d''impression', '602000'),
    ('أجور ومكافآت المستخدمين', 'Rémunérations du personnel', '641000'),
    ('عمولات ومصاريف مصرفية', 'Frais bancaires et commissions', '627000'),
    ('رسوم وضرائب تشغيلية', 'Impôts et taxes d''exploitation', '635000'),
    ('مصاريف عامة ونثريات', 'Frais généraux divers', '615000')
ON CONFLICT (name_ar) DO NOTHING;

-- 5. Operating Expenses (سجل المصاريف)
CREATE TABLE IF NOT EXISTS expenses (
    id                BIGSERIAL PRIMARY KEY,
    expense_number    VARCHAR(30) NOT NULL UNIQUE,
    expense_date      DATE NOT NULL DEFAULT CURRENT_DATE,
    category_id       BIGINT NOT NULL REFERENCES expense_categories(id) ON DELETE RESTRICT,
    amount            NUMERIC(14,2) NOT NULL,
    payment_method    VARCHAR(20) NOT NULL DEFAULT 'CASH', -- 'CASH', 'BANK', 'CCP'
    cash_account_id   BIGINT REFERENCES cash_accounts(id) ON DELETE SET NULL,
    beneficiary       VARCHAR(200),
    description       VARCHAR(500) NOT NULL,
    receipt_reference VARCHAR(100),
    created_by        BIGINT REFERENCES users(id) ON DELETE SET NULL,
    journal_entry_id  BIGINT REFERENCES journal_entries(id) ON DELETE SET NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exp_number ON expenses(expense_number);
CREATE INDEX IF NOT EXISTS idx_exp_category ON expenses(category_id);
CREATE INDEX IF NOT EXISTS idx_exp_date ON expenses(expense_date);

CREATE SEQUENCE IF NOT EXISTS expense_number_seq START 1;
CREATE SEQUENCE IF NOT EXISTS cash_tx_seq START 1;
CREATE SEQUENCE IF NOT EXISTS cash_session_seq START 1;
