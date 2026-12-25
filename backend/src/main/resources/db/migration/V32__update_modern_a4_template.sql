-- V32__update_modern_a4_template.sql
-- LibrairiePro: Official Modern A4 Invoice Template (MODERN_A4) with Full JSON Configuration

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM invoice_templates WHERE code = 'MODERN_A4') THEN
        UPDATE invoice_templates
        SET name = 'القالب العصري A4 (فواتير الشركات والإدارات)',
            paper_size = 'A4',
            doc_type = 'SALE',
            is_active = TRUE,
            is_system = TRUE,
            version = version + 1,
            config_json = '{"paperSize":"A4","fontFamily":"Tajawal","fontSize":12,"headerFontSize":20,"density":"normal","lineHeight":1.5,"accentColor":"#1e40af","backgroundColor":"#ffffff","direction":"rtl","headerLayout":"logo-center","dateFormat":"dd/MM/yyyy","showLogo":true,"logoPosition":"center","logoWidth":180,"showStoreName":true,"showLegalDetails":false,"showAddress":true,"showPhone":true,"showDocTitle":true,"showDocNumber":true,"showDate":true,"showTime":false,"showCustomer":true,"showSubtotal":true,"showDiscount":true,"showTax":true,"showGrandTotal":true,"showPaidChange":true,"showPaidAmount":true,"showRemainingAmount":true,"showTafqeet":true,"showNotes":true,"showBankDetails":true,"showStamp":false,"showManagerSignature":true,"managerSignatureTitle":"توقيع المدير","managerSignatureUrl":"","showQr":true,"qrPosition":"footer","qrValueSource":"invoiceVerificationPayload","showBarcode":true,"barcode":{"enabled":true,"format":"CODE128","valueSource":"invoiceNumber","position":"footer","displayValue":true,"height":48,"widthScale":2},"showFooter":true,"footerMessage":"فاتورة محررة بالدينار الجزائري - شكراً لتعاملكم مع مؤسستنا","watermark":{"enabled":true,"opacity":0.05,"size":380,"imageUrl":"/assets/img/librairiepro_book_logo_transparent.png","position":"center","behindContent":true,"preserveAspectRatio":true},"columns":{"sku":true,"name":true,"qty":true,"unitPrice":true,"discount":true,"tax":true,"total":true},"blockOffsets":{},"blockZIndexes":{}}',
            updated_at = NOW()
        WHERE code = 'MODERN_A4';
    ELSE
        INSERT INTO invoice_templates (
            code, name, paper_size, doc_type, is_active, is_default, is_system, version, config_json, created_at, updated_at
        ) VALUES (
            'MODERN_A4',
            'القالب العصري A4 (فواتير الشركات والإدارات)',
            'A4',
            'SALE',
            TRUE,
            FALSE,
            TRUE,
            1,
            '{"paperSize":"A4","fontFamily":"Tajawal","fontSize":12,"headerFontSize":20,"density":"normal","lineHeight":1.5,"accentColor":"#1e40af","backgroundColor":"#ffffff","direction":"rtl","headerLayout":"logo-center","dateFormat":"dd/MM/yyyy","showLogo":true,"logoPosition":"center","logoWidth":180,"showStoreName":true,"showLegalDetails":false,"showAddress":true,"showPhone":true,"showDocTitle":true,"showDocNumber":true,"showDate":true,"showTime":false,"showCustomer":true,"showSubtotal":true,"showDiscount":true,"showTax":true,"showGrandTotal":true,"showPaidChange":true,"showPaidAmount":true,"showRemainingAmount":true,"showTafqeet":true,"showNotes":true,"showBankDetails":true,"showStamp":false,"showManagerSignature":true,"managerSignatureTitle":"توقيع المدير","managerSignatureUrl":"","showQr":true,"qrPosition":"footer","qrValueSource":"invoiceVerificationPayload","showBarcode":true,"barcode":{"enabled":true,"format":"CODE128","valueSource":"invoiceNumber","position":"footer","displayValue":true,"height":48,"widthScale":2},"showFooter":true,"footerMessage":"فاتورة محررة بالدينار الجزائري - شكراً لتعاملكم مع مؤسستنا","watermark":{"enabled":true,"opacity":0.05,"size":380,"imageUrl":"/assets/img/librairiepro_book_logo_transparent.png","position":"center","behindContent":true,"preserveAspectRatio":true},"columns":{"sku":true,"name":true,"qty":true,"unitPrice":true,"discount":true,"tax":true,"total":true},"blockOffsets":{},"blockZIndexes":{}}',
            NOW(),
            NOW()
        );
    END IF;

    -- Update commercial registers default logo and stamp if not set
    UPDATE commercial_registers
    SET logo_url = COALESCE(logo_url, '/assets/img/librairiepro_book_logo_transparent.png'),
        stamp_url = COALESCE(stamp_url, '/assets/img/librairiepro_stamp_transparent.png');
END $$;
