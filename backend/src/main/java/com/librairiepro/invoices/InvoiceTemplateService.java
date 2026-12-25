package com.librairiepro.invoices;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.librairiepro.audit.AuditService;
import com.librairiepro.registers.CommercialRegister;
import com.librairiepro.registers.CommercialRegisterRepository;
import com.librairiepro.sales.SaleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@Transactional
public class InvoiceTemplateService {

    private final InvoiceTemplateRepository templateRepository;
    private final CommercialRegisterRepository registerRepository;
    private final SaleRepository saleRepository;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    public InvoiceTemplateService(
            InvoiceTemplateRepository templateRepository,
            CommercialRegisterRepository registerRepository,
            SaleRepository saleRepository,
            AuditService auditService,
            ObjectMapper objectMapper
    ) {
        this.templateRepository = templateRepository;
        this.registerRepository = registerRepository;
        this.saleRepository = saleRepository;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<InvoiceTemplateDto.Response> listAll(boolean activeOnly) {
        List<InvoiceTemplate> list = activeOnly
                ? templateRepository.findByActiveTrueOrderByCreatedAtDesc()
                : templateRepository.findAllByOrderByCreatedAtDesc();

        return list.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public InvoiceTemplateDto.Response get(Long id) {
        return toResponse(find(id));
    }

    @Transactional(readOnly = true)
    public InvoiceTemplateDto.Response getByCode(String code) {
        InvoiceTemplate t = templateRepository.findByCode(code)
                .orElseThrow(() -> new IllegalArgumentException("قالب الفاتورة غير موجود: " + code));
        return toResponse(t);
    }

    public InvoiceTemplateDto.Response create(InvoiceTemplateDto.Request req, Long userId) {
        validateConfigJson(req.configJson());

        String code = req.code().trim().toUpperCase();
        var existing = templateRepository.findByCode(code);
        if (existing.isPresent()) {
            // If template with this code already exists, update it cleanly (Upsert support for JSON imports)
            return update(existing.get().getId(), req, userId);
        }

        InvoiceTemplate t = new InvoiceTemplate();
        t.setCode(code);
        t.setName(req.name().trim());
        t.setPaperSize(req.paperSize() != null ? req.paperSize() : "80mm");
        t.setCommercialRegisterId(req.commercialRegisterId());
        t.setDocType(req.docType() != null ? req.docType().toUpperCase() : "ALL");
        t.setActive(req.active() != null ? req.active() : true);
        t.setDefaultTemplate(req.defaultTemplate() != null ? req.defaultTemplate() : false);
        t.setSystemTemplate(false);
        t.setVersion(1);
        t.setConfigJson(req.configJson().trim());

        InvoiceTemplate saved = templateRepository.save(t);

        if (Boolean.TRUE.equals(saved.getDefaultTemplate())) {
            templateRepository.clearOtherDefaults(saved.getId());
        }

        auditService.log("CREATE", "INVOICE_TEMPLATE", saved.getId(),
                "إنشاء أو استيراد قالب فواتير: " + saved.getName() + " (" + saved.getCode() + ")");

        return toResponse(saved);
    }

    public InvoiceTemplateDto.Response update(Long id, InvoiceTemplateDto.Request req, Long userId) {
        validateConfigJson(req.configJson());
        InvoiceTemplate t = find(id);

        String code = req.code().trim().toUpperCase();
        if (!t.getCode().equalsIgnoreCase(code) && templateRepository.existsByCode(code)) {
            throw new IllegalArgumentException("رمز القالب مستخدم بالفعل: " + code);
        }

        t.setCode(code);
        t.setName(req.name().trim());
        if (req.paperSize() != null) t.setPaperSize(req.paperSize());
        t.setCommercialRegisterId(req.commercialRegisterId());
        if (req.docType() != null) t.setDocType(req.docType().toUpperCase());
        if (req.active() != null) t.setActive(req.active());
        t.setConfigJson(req.configJson().trim());
        t.setVersion(t.getVersion() + 1);

        if (req.defaultTemplate() != null) {
            t.setDefaultTemplate(req.defaultTemplate());
            if (req.defaultTemplate()) {
                templateRepository.clearOtherDefaults(t.getId());
            }
        }

        InvoiceTemplate saved = templateRepository.save(t);
        auditService.log("UPDATE", "INVOICE_TEMPLATE", saved.getId(),
                "تحديث قالب الفاتورة: " + saved.getName() + " إلى الإصدار " + saved.getVersion());

        return toResponse(saved);
    }

    public void delete(Long id, Long userId) {
        InvoiceTemplate t = find(id);

        // Safeguard: Ensure at least one template remains in the system
        if (templateRepository.count() <= 1) {
            throw new IllegalStateException("لا يمكن حذف القالب الوحيد المتبقي في النظام. يرجى إنشاء أو استيراد قالب بديل أولاً.");
        }

        // Check if referenced by commercial registers as explicit default
        List<CommercialRegister> regs = registerRepository.findAll();
        boolean usedInReg = regs.stream().anyMatch(r -> id.equals(r.getDefaultTemplateId()));
        if (usedInReg) {
            throw new IllegalStateException("لا يمكن حذف هذا القالب لأنه مخصص كقالب افتراضي لأحد السجلات التجارية. يرجى تغيير قالب السجل أولاً.");
        }

        // If deleting the default template, designate another active template as default
        if (Boolean.TRUE.equals(t.getDefaultTemplate())) {
            templateRepository.findByActiveTrueOrderByCreatedAtDesc().stream()
                    .filter(other -> !other.getId().equals(id))
                    .findFirst()
                    .ifPresent(newDef -> {
                        newDef.setDefaultTemplate(true);
                        templateRepository.save(newDef);
                    });
        }

        auditService.log("DELETE", "INVOICE_TEMPLATE", t.getId(),
                "حذف قالب الفاتورة: " + t.getName() + " (" + t.getCode() + ")");

        templateRepository.delete(t);
    }

    public InvoiceTemplateDto.Response duplicate(Long id, String newName, String newCode, Long userId) {
        InvoiceTemplate src = find(id);

        String code = (newCode != null && !newCode.isBlank())
                ? newCode.trim().toUpperCase()
                : (src.getCode() + "_COPY");

        if (templateRepository.existsByCode(code)) {
            code = code + "_" + System.currentTimeMillis() % 10000;
        }

        String name = (newName != null && !newName.isBlank())
                ? newName.trim()
                : (src.getName() + " (نسخة)");

        InvoiceTemplate copy = new InvoiceTemplate();
        copy.setCode(code);
        copy.setName(name);
        copy.setPaperSize(src.getPaperSize());
        copy.setCommercialRegisterId(src.getCommercialRegisterId());
        copy.setDocType(src.getDocType());
        copy.setActive(true);
        copy.setDefaultTemplate(false);
        copy.setSystemTemplate(false);
        copy.setVersion(1);
        copy.setConfigJson(src.getConfigJson());

        InvoiceTemplate saved = templateRepository.save(copy);
        auditService.log("CREATE", "INVOICE_TEMPLATE", saved.getId(),
                "استنساخ قالب الفاتورة [" + src.getName() + "] إلى [" + saved.getName() + "]");

        return toResponse(saved);
    }

    public void setDefault(Long id, Long userId) {
        InvoiceTemplate t = find(id);
        t.setDefaultTemplate(true);
        t.setActive(true);
        templateRepository.save(t);
        templateRepository.clearOtherDefaults(id);

        auditService.log("UPDATE", "INVOICE_TEMPLATE", t.getId(),
                "تعيين القالب [" + t.getName() + "] كقالب افتراضي عام للفواتير");
    }

    /**
     * Unified 4-level priority template resolution engine:
     * 1. Register-specific template (assigned to commercial register)
     * 2. Document-type specific template (assigned to SALE, PROFORMA, etc.)
     * 3. Global active default template
     * 4. System fallback template
     */
    @Transactional(readOnly = true)
    public InvoiceTemplateDto.ResolvedTemplate resolveTemplate(Long registerId, String docType) {
        String safeDocType = (docType == null || docType.isBlank()) ? "SALE" : docType.trim().toUpperCase();

        // Level 1: Check Commercial Register's assigned template
        if (registerId != null) {
            Optional<CommercialRegister> regOpt = registerRepository.findById(registerId);
            if (regOpt.isPresent() && regOpt.get().getDefaultTemplateId() != null) {
                Optional<InvoiceTemplate> regTpl = templateRepository.findById(regOpt.get().getDefaultTemplateId());
                if (regTpl.isPresent() && Boolean.TRUE.equals(regTpl.get().getActive())) {
                    return toResolved(regTpl.get(), "REGISTER");
                }
            }
        }

        // Level 2: Check Document-Type template
        Optional<InvoiceTemplate> docTypeTpl = templateRepository.findFirstByDocTypeAndActiveTrue(safeDocType);
        if (docTypeTpl.isPresent()) {
            return toResolved(docTypeTpl.get(), "DOC_TYPE");
        }

        // Level 3: Global Active Default Template
        Optional<InvoiceTemplate> defTpl = templateRepository.findFirstByDefaultTemplateTrueAndActiveTrue();
        if (defTpl.isPresent()) {
            return toResolved(defTpl.get(), "GLOBAL_DEFAULT");
        }

        // Level 4: System Fallback
        List<InvoiceTemplate> allActive = templateRepository.findByActiveTrueOrderByCreatedAtDesc();
        if (!allActive.isEmpty()) {
            return toResolved(allActive.get(0), "SYSTEM_FALLBACK");
        }

        // Ultimate safety: Return default JSON configuration
        return new InvoiceTemplateDto.ResolvedTemplate(
                0L, "FALLBACK", "القالب الافتراضي", "80mm", safeDocType, 1,
                "{\"paperSize\":\"80mm\",\"fontFamily\":\"Cairo\",\"fontSize\":12,\"showLogo\":true,\"showQr\":true}",
                "HARDCODED_FALLBACK"
        );
    }

    private void validateConfigJson(String json) {
        if (json == null || json.isBlank()) {
            throw new IllegalArgumentException("محتوى إعدادات وتصميم القالب (JSON) مطلوب ولا يمكن تركه فارغاً");
        }
        try {
            JsonNode root = objectMapper.readTree(json);
            if (!root.isObject()) {
                throw new IllegalArgumentException("يجب أن تكون إعدادات القالب كائن JSON صالح");
            }
        } catch (Exception e) {
            throw new IllegalArgumentException("تنسيق JSON غير صالح لإعدادات القالب: " + e.getMessage());
        }
    }

    private InvoiceTemplate find(Long id) {
        return templateRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("قالب الفاتورة غير موجود: " + id));
    }

    private InvoiceTemplateDto.Response toResponse(InvoiceTemplate t) {
        String regName = null;
        if (t.getCommercialRegisterId() != null) {
            regName = registerRepository.findById(t.getCommercialRegisterId())
                    .map(CommercialRegister::getTradeName).orElse(null);
        }

        return new InvoiceTemplateDto.Response(
                t.getId(), t.getCode(), t.getName(), t.getPaperSize(),
                t.getCommercialRegisterId(), regName, t.getDocType(),
                t.getActive(), t.getDefaultTemplate(), t.getSystemTemplate(),
                t.getVersion(), t.getConfigJson(), t.getCreatedAt(), t.getUpdatedAt()
        );
    }

    private InvoiceTemplateDto.ResolvedTemplate toResolved(InvoiceTemplate t, String source) {
        return new InvoiceTemplateDto.ResolvedTemplate(
                t.getId(), t.getCode(), t.getName(), t.getPaperSize(),
                t.getDocType(), t.getVersion(), t.getConfigJson(), source
        );
    }
}
