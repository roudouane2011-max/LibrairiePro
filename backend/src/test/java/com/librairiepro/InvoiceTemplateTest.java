package com.librairiepro;

import com.librairiepro.invoices.InvoiceTemplate;
import com.librairiepro.invoices.InvoiceTemplateDto;
import com.librairiepro.invoices.InvoiceTemplateRepository;
import com.librairiepro.invoices.InvoiceTemplateService;
import com.librairiepro.registers.CommercialRegister;
import com.librairiepro.registers.CommercialRegisterRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class InvoiceTemplateTest {

    @Autowired private InvoiceTemplateService templateService;
    @Autowired private InvoiceTemplateRepository templateRepository;
    @Autowired private CommercialRegisterRepository registerRepository;

    private CommercialRegister reg1;
    private InvoiceTemplate globalTpl;
    private InvoiceTemplate registerTpl;
    private InvoiceTemplate proformaTpl;

    @BeforeEach
    void setUp() {
        reg1 = registerRepository.findByCode("CR-01").orElseGet(() ->
                registerRepository.save(CommercialRegister.builder()
                        .code("CR-01")
                        .tradeName("مكتبة ومطبعة النجاح")
                        .invoicePrefix("R1")
                        .active(true)
                        .defaultRegister(true)
                        .build())
        );

        // Global default template
        globalTpl = new InvoiceTemplate();
        globalTpl.setCode("TEST_GLOBAL_TPL");
        globalTpl.setName("القالب العام الافتراضي");
        globalTpl.setPaperSize("A4");
        globalTpl.setDocType("ALL");
        globalTpl.setActive(true);
        globalTpl.setDefaultTemplate(true);
        globalTpl.setSystemTemplate(false);
        globalTpl.setConfigJson("{\"fontFamily\":\"Cairo\",\"paper\":\"A4\"}");
        globalTpl = templateRepository.save(globalTpl);

        // Doc-type specific template for PROFORMA
        proformaTpl = new InvoiceTemplate();
        proformaTpl.setCode("TEST_PROFORMA_TPL");
        proformaTpl.setName("قالب الفاتورة الشكلية");
        proformaTpl.setPaperSize("A4");
        proformaTpl.setDocType("PROFORMA");
        proformaTpl.setActive(true);
        proformaTpl.setDefaultTemplate(false);
        proformaTpl.setSystemTemplate(false);
        proformaTpl.setConfigJson("{\"fontFamily\":\"Cairo\",\"paper\":\"A4\"}");
        proformaTpl = templateRepository.save(proformaTpl);

        // Register-specific template
        registerTpl = new InvoiceTemplate();
        registerTpl.setCode("TEST_REG1_TPL");
        registerTpl.setName("قالب السجل التجاري الأول");
        registerTpl.setPaperSize("80mm");
        registerTpl.setCommercialRegisterId(reg1.getId());
        registerTpl.setDocType("ALL");
        registerTpl.setActive(true);
        registerTpl.setDefaultTemplate(false);
        registerTpl.setSystemTemplate(false);
        registerTpl.setConfigJson("{\"fontFamily\":\"Cairo\",\"paper\":\"80mm\"}");
        registerTpl = templateRepository.save(registerTpl);
    }

    @Test
    void test4TierTemplateResolutionPriority() {
        // Priority 1: When register has a designated template, it MUST take priority
        reg1.setDefaultTemplateId(registerTpl.getId());
        registerRepository.save(reg1);

        InvoiceTemplateDto.ResolvedTemplate res1 = templateService.resolveTemplate(reg1.getId(), "FV");
        assertThat(res1.code()).isEqualTo("TEST_REG1_TPL");
        assertThat(res1.name()).isEqualTo("قالب السجل التجاري الأول");
        assertThat(res1.resolutionSource()).isEqualTo("REGISTER");

        // Priority 2: When register has no default template, DocType template takes priority
        reg1.setDefaultTemplateId(null);
        registerRepository.save(reg1);

        InvoiceTemplateDto.ResolvedTemplate res2 = templateService.resolveTemplate(reg1.getId(), "PROFORMA");
        assertThat(res2.code()).isEqualTo("TEST_PROFORMA_TPL");
        assertThat(res2.resolutionSource()).isEqualTo("DOC_TYPE");

        // Priority 3: When no DocType template matches, Global Default template is selected
        InvoiceTemplateDto.ResolvedTemplate res3 = templateService.resolveTemplate(reg1.getId(), "BL");
        assertThat(res3.code()).isEqualTo("TEST_GLOBAL_TPL");
        assertThat(res3.resolutionSource()).isEqualTo("GLOBAL_DEFAULT");
    }

    @Test
    void testTemplateDuplicationAndJsonValidation() {
        // Duplicate existing template
        InvoiceTemplateDto.Response duplicated = templateService.duplicate(globalTpl.getId(), "نسخة تجريبية من القالب", "TEST_GLOBAL_COPY", 1L);
        assertThat(duplicated).isNotNull();
        assertThat(duplicated.name()).isEqualTo("نسخة تجريبية من القالب");
        assertThat(duplicated.systemTemplate()).isFalse();
        assertThat(duplicated.defaultTemplate()).isFalse();

        // Export JSON layout
        String jsonExport = templateService.get(duplicated.id()).configJson();
        assertThat(jsonExport).contains("Cairo");

        // Update with invalid JSON should be rejected with clear validation error
        var badReq = new InvoiceTemplateDto.Request(
                duplicated.code(),
                duplicated.name(),
                duplicated.paperSize(),
                duplicated.commercialRegisterId(),
                duplicated.docType(),
                duplicated.active(),
                duplicated.defaultTemplate(),
                "invalid-non-json-content"
        );

        assertThatThrownBy(() -> templateService.update(duplicated.id(), badReq, 1L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("تنسيق JSON غير صالح");
    }

    @Test
    void testSystemTemplateDeletionProtection() {
        InvoiceTemplate tpl = new InvoiceTemplate();
        tpl.setCode("TEST_DELETABLE");
        tpl.setName("قالب تجريبي قابل للحذف");
        tpl.setPaperSize("80mm");
        tpl.setDocType("ALL");
        tpl.setActive(true);
        tpl.setDefaultTemplate(false);
        tpl.setSystemTemplate(false);
        tpl.setConfigJson("{}");
        tpl = templateRepository.save(tpl);

        // Assigned to register -> cannot delete
        reg1.setDefaultTemplateId(tpl.getId());
        registerRepository.save(reg1);

        final Long tplId = tpl.getId();
        assertThatThrownBy(() -> templateService.delete(tplId, 1L))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("مخصص كقالب افتراضي لأحد السجلات التجارية");

        // Unassigned -> can delete cleanly
        reg1.setDefaultTemplateId(null);
        registerRepository.save(reg1);
        templateService.delete(tplId, 1L);
        assertThat(templateRepository.findById(tplId)).isEmpty();
    }

    @Test
    void testModernA4TemplateConfigValidation() {
        String modernJson = """
        {
          "paperSize": "A4",
          "fontFamily": "Cairo",
          "fontSize": 12,
          "headerFontSize": 20,
          "density": "normal",
          "lineHeight": 1.5,
          "accentColor": "#1e40af",
          "backgroundColor": "#ffffff",
          "direction": "rtl",
          "headerLayout": "logo-right-name-left",
          "dateFormat": "dd/MM/yyyy",
          "showLogo": true,
          "logoPosition": "right",
          "logoWidth": 180,
          "showStoreName": true,
          "showLegalDetails": true,
          "showAddress": true,
          "showPhone": true,
          "showDocTitle": true,
          "showDocNumber": true,
          "showDate": true,
          "showTime": true,
          "showCustomer": true,
          "showSubtotal": true,
          "showDiscount": true,
          "showTax": true,
          "showGrandTotal": true,
          "showPaidChange": true,
          "showPaidAmount": true,
          "showRemainingAmount": true,
          "showTafqeet": true,
          "showNotes": true,
          "showBankDetails": true,
          "showStamp": true,
          "showQr": true,
          "qrPosition": "footer",
          "qrValueSource": "invoiceVerificationPayload",
          "showBarcode": true,
          "barcode": {
            "enabled": true,
            "format": "CODE128",
            "valueSource": "invoiceNumber",
            "position": "footer",
            "displayValue": true,
            "height": 48,
            "widthScale": 2
          },
          "showFooter": true,
          "footerMessage": "فاتورة محررة بالدينار الجزائري - شكراً لتعاملكم مع مؤسستنا",
          "watermark": {
            "enabled": true,
            "opacity": 0.05,
            "size": 380,
            "imageUrl": "/assets/img/librairiepro_book_logo_transparent.png",
            "position": "center",
            "behindContent": true,
            "preserveAspectRatio": true
          },
          "columns": {
            "sku": true,
            "name": true,
            "qty": true,
            "unitPrice": true,
            "discount": true,
            "tax": true,
            "total": true
          }
        }
        """;

        InvoiceTemplateDto.Request req = new InvoiceTemplateDto.Request(
                "MODERN_A4",
                "القالب العصري A4 (فواتير الشركات والإدارات)",
                "A4",
                null,
                "SALE",
                true,
                false,
                modernJson
        );

        InvoiceTemplateDto.Response created = templateService.create(req, 1L);
        assertThat(created).isNotNull();
        assertThat(created.code()).isEqualTo("MODERN_A4");
        assertThat(created.paperSize()).isEqualTo("A4");
        assertThat(created.docType()).isEqualTo("SALE");
        assertThat(created.configJson()).contains("Cairo");
        assertThat(created.configJson()).contains("CODE128");
        assertThat(created.configJson()).contains("librairiepro_book_logo_transparent.png");
    }
}
