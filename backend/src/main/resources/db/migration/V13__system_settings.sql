-- V13__system_settings.sql

CREATE TABLE system_settings (
    id          BIGSERIAL PRIMARY KEY,
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value VARCHAR(2000),
    category    VARCHAR(30) NOT NULL DEFAULT 'GENERAL',
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_settings_category ON system_settings(category);

INSERT INTO system_settings (setting_key, setting_value, category) VALUES
    ('shop.name',           'LibrairiePro',       'GENERAL'),
    ('shop.name_ar',        'مكتبة LibrairiePro', 'GENERAL'),
    ('shop.address',        '',                   'GENERAL'),
    ('shop.phone',          '',                   'GENERAL'),
    ('shop.email',          '',                   'GENERAL'),
    ('shop.nif',            '',                   'GENERAL'),
    ('shop.rc',             '',                   'GENERAL'),
    ('shop.logo_url',       '',                   'GENERAL'),
    ('pos.default_tax',     '0',                  'POS'),
    ('pos.low_stock_threshold', '5',              'POS'),
    ('receipt.header',      'شكرًا لزيارتكم',      'RECEIPT'),
    ('receipt.footer',      'نتمنى لكم يومًا سعيدًا', 'RECEIPT'),
    ('receipt.show_logo',   'false',              'RECEIPT'),
    ('receipt.show_nif',    'false',              'RECEIPT'),
    ('receipt.printer_width','80',                'RECEIPT'),
    ('receipt.currency',    'DA',                 'RECEIPT');
