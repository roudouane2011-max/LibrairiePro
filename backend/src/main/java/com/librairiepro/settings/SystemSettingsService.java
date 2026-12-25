package com.librairiepro.settings;

import com.librairiepro.registers.CommercialRegister;
import com.librairiepro.registers.CommercialRegisterRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Settings service that transparently merges:
 *   - System-wide key-value settings (barcode, backup, pos, receipt, doc, ...)
 *   - Register-specific fields (shop.name, shop.address, shop.rc, ...) read from the
 *     CURRENTLY ACTIVE commercial register.
 *
 * <p>When the user changes the default register, shop.* values automatically
 * reflect the new register — no changes needed in the frontend.
 *
 * <p>On save, shop.* keys are written back to the register, not to system_settings.
 */
@Service
@Transactional
public class SystemSettingsService {

    private static final Logger log = LoggerFactory.getLogger(SystemSettingsService.class);

    private final SystemSettingRepository repository;
    private final CommercialRegisterRepository registerRepository;

    public SystemSettingsService(SystemSettingRepository repository,
                                  CommercialRegisterRepository registerRepository) {
        this.repository = repository;
        this.registerRepository = registerRepository;
    }

    // ═══════════════════════════════════════════════════════════════
    //  READ — merged (system + active register)
    // ═══════════════════════════════════════════════════════════════

    @Transactional(readOnly = true)
    public Map<String, String> getAll() {
        Map<String, String> map = new LinkedHashMap<>();
        repository.findAll().forEach(s -> map.put(s.getSettingKey(), nz(s.getSettingValue())));

        // Overlay active register fields (they take precedence over system_settings)
        overlayActiveRegister(map);
        return map;
    }

    @Transactional(readOnly = true)
    public Map<String, String> getByCategory(String category) {
        Map<String, String> map = new LinkedHashMap<>();
        repository.findByCategoryOrderBySettingKeyAsc(category)
                .forEach(s -> map.put(s.getSettingKey(), nz(s.getSettingValue())));
        return map;
    }

    @Transactional(readOnly = true)
    public String get(String key) {
        // If key belongs to register, read from register
        if (key != null && key.startsWith("shop.")) {
            Map<String, String> regMap = new LinkedHashMap<>();
            overlayActiveRegister(regMap);
            return regMap.get(key);
        }
        return repository.findBySettingKey(key).map(SystemSetting::getSettingValue).orElse(null);
    }

    // ═══════════════════════════════════════════════════════════════
    //  WRITE — split payload: shop.* → register, rest → system_settings
    // ═══════════════════════════════════════════════════════════════

    public void updateAll(Map<String, String> values) {
        if (values == null || values.isEmpty()) return;

        Map<String, String> registerFields = new LinkedHashMap<>();
        Map<String, String> systemFields = new LinkedHashMap<>();

        for (Map.Entry<String, String> e : values.entrySet()) {
            if (e.getKey() != null && e.getKey().startsWith("shop.")) {
                registerFields.put(e.getKey(), e.getValue());
            } else {
                systemFields.put(e.getKey(), e.getValue());
            }
        }

        // ─── Update active register ───
        if (!registerFields.isEmpty()) {
            updateActiveRegister(registerFields);
        }

        // ─── Update system settings ───
        for (Map.Entry<String, String> e : systemFields.entrySet()) {
            SystemSetting s = repository.findBySettingKey(e.getKey())
                    .orElseGet(() -> SystemSetting.builder()
                            .settingKey(e.getKey())
                            .category("GENERAL")
                            .build());
            s.setSettingValue(e.getValue());
            repository.save(s);
        }
    }

    // ═══════════════════════════════════════════════════════════════
    //  RECEIPT / PUBLIC — same merge logic
    // ═══════════════════════════════════════════════════════════════

    public Map<String, String> getReceiptSettings() {
        Map<String, String> all = getAll();
        Map<String, String> receipt = new LinkedHashMap<>();
        all.forEach((k, v) -> {
            if (k.startsWith("receipt.") || k.startsWith("shop.") || k.startsWith("doc.")) {
                receipt.put(k, v);
            }
        });
        return receipt;
    }

    public Map<String, String> getPublicSettings() {
        return getReceiptSettings();
    }

    // ═══════════════════════════════════════════════════════════════
    //  INTERNAL — register overlay & update
    // ═══════════════════════════════════════════════════════════════

    private void overlayActiveRegister(Map<String, String> target) {
        CommercialRegister reg = getActiveRegister();
        if (reg == null) return;

        target.put("shop.name",            nz(reg.getTradeName()));
        target.put("shop.name_ar",         nz(reg.getTradeName()));
        target.put("shop.name_fr",         nz(reg.getTradeNameFr()));
        target.put("shop.address",         nz(reg.getAddress()));
        target.put("shop.city",            nz(reg.getCity()));
        target.put("shop.phone",           nz(reg.getPhone()));
        target.put("shop.email",           nz(reg.getEmail()));
        target.put("shop.rc",              nz(reg.getRcNumber()));
        target.put("shop.nif",             nz(reg.getNifNumber()));
        target.put("shop.nis",             nz(reg.getNisNumber()));
        target.put("shop.ai",              nz(reg.getAiNumber()));
        target.put("shop.logo_url",        nz(reg.getLogoUrl()));
        target.put("shop.stamp_url",       nz(reg.getStampUrl()));
        target.put("shop.bank_details",    nz(reg.getBankDetails()));
        target.put("shop.tax_regime",      nz(reg.getTaxRegime()));
        target.put("shop.activity",        nz(reg.getActivityDescription()));
        target.put("shop.invoice_header",  nz(reg.getInvoiceHeaderText()));
        target.put("shop.invoice_footer",  nz(reg.getInvoiceFooterText()));
        target.put("shop.tva_subject",     String.valueOf(Boolean.TRUE.equals(reg.getTvaSubject())));
        target.put("shop.default_tva_rate", reg.getDefaultTvaRate() != null
                ? reg.getDefaultTvaRate().toPlainString() : "0.00");
        target.put("shop.register_code",   nz(reg.getCode()));
        target.put("shop.invoice_prefix",  nz(reg.getInvoicePrefix()));
    }

    private void updateActiveRegister(Map<String, String> values) {
        CommercialRegister reg = getActiveRegister();
        if (reg == null) {
            log.warn("updateActiveRegister called but no active register exists — ignoring shop.* fields");
            return;
        }

        if (values.containsKey("shop.name") && values.get("shop.name") != null) {
            reg.setTradeName(values.get("shop.name"));
        }
        if (values.containsKey("shop.name_fr")) {
            reg.setTradeNameFr(strOrNull(values.get("shop.name_fr")));
        }
        if (values.containsKey("shop.address")) {
            reg.setAddress(strOrNull(values.get("shop.address")));
        }
        if (values.containsKey("shop.city")) {
            reg.setCity(strOrNull(values.get("shop.city")));
        }
        if (values.containsKey("shop.phone")) {
            reg.setPhone(strOrNull(values.get("shop.phone")));
        }
        if (values.containsKey("shop.email")) {
            reg.setEmail(strOrNull(values.get("shop.email")));
        }
        if (values.containsKey("shop.rc")) {
            reg.setRcNumber(strOrNull(values.get("shop.rc")));
        }
        if (values.containsKey("shop.nif")) {
            reg.setNifNumber(strOrNull(values.get("shop.nif")));
        }
        if (values.containsKey("shop.nis")) {
            reg.setNisNumber(strOrNull(values.get("shop.nis")));
        }
        if (values.containsKey("shop.ai")) {
            reg.setAiNumber(strOrNull(values.get("shop.ai")));
        }
        if (values.containsKey("shop.logo_url")) {
            reg.setLogoUrl(strOrNull(values.get("shop.logo_url")));
        }
        if (values.containsKey("shop.stamp_url")) {
            reg.setStampUrl(strOrNull(values.get("shop.stamp_url")));
        }
        if (values.containsKey("shop.bank_details")) {
            reg.setBankDetails(strOrNull(values.get("shop.bank_details")));
        }
        if (values.containsKey("shop.tax_regime")) {
            reg.setTaxRegime(strOrNull(values.get("shop.tax_regime")));
        }
        if (values.containsKey("shop.activity")) {
            reg.setActivityDescription(strOrNull(values.get("shop.activity")));
        }
        if (values.containsKey("shop.invoice_header")) {
            reg.setInvoiceHeaderText(strOrNull(values.get("shop.invoice_header")));
        }
        if (values.containsKey("shop.invoice_footer")) {
            reg.setInvoiceFooterText(strOrNull(values.get("shop.invoice_footer")));
        }
        if (values.containsKey("shop.tva_subject")) {
            reg.setTvaSubject("true".equalsIgnoreCase(values.get("shop.tva_subject")));
        }
        if (values.containsKey("shop.default_tva_rate")) {
            try {
                reg.setDefaultTvaRate(new java.math.BigDecimal(values.get("shop.default_tva_rate")));
            } catch (Exception ignored) { }
        }
        if (values.containsKey("shop.invoice_prefix")) {
            reg.setInvoicePrefix(strOrNull(values.get("shop.invoice_prefix")));
        }

        registerRepository.save(reg);
        log.info("Active register [{}] updated via settings page", reg.getCode());
    }

    private CommercialRegister getActiveRegister() {
        return registerRepository.findFirstByDefaultRegisterTrue()
                .orElseGet(() -> registerRepository.findAll().stream()
                        .filter(r -> Boolean.TRUE.equals(r.getActive()))
                        .findFirst().orElse(null));
    }

    private static String nz(String s) { return s == null ? "" : s; }
    private static String strOrNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }
}
