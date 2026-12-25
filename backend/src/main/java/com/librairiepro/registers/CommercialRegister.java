package com.librairiepro.registers;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "commercial_registers")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CommercialRegister {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(name = "trade_name", nullable = false, length = 250)
    private String tradeName;

    @Column(name = "trade_name_fr", length = 250)
    private String tradeNameFr;

    @Column(name = "rc_number", length = 100)
    private String rcNumber;

    @Column(name = "nif_number", length = 100)
    private String nifNumber;

    @Column(name = "nis_number", length = 100)
    private String nisNumber;

    @Column(name = "ai_number", length = 100)
    private String aiNumber;

    @Column(length = 500)
    private String address;

    @Column(length = 100)
    @Builder.Default
    private String city = "المنيعة";

    @Column(length = 50)
    private String phone;

    @Column(length = 100)
    private String email;

    @Column(name = "activity_description", columnDefinition = "TEXT")
    private String activityDescription;

    @Column(name = "tax_regime", nullable = false, length = 30)
    @Builder.Default
    private String taxRegime = "IFU"; // "IFU", "REEL", "EXEMPT"

    @Column(name = "tva_subject", nullable = false)
    @Builder.Default
    private Boolean tvaSubject = false;

    @Column(name = "default_tva_rate", nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal defaultTvaRate = new BigDecimal("19.00");

    @Column(name = "invoice_header_text", columnDefinition = "TEXT")
    private String invoiceHeaderText;

    @Column(name = "invoice_footer_text", columnDefinition = "TEXT")
    private String invoiceFooterText;

    @Column(name = "invoice_prefix", length = 20)
    @Builder.Default
    private String invoicePrefix = "R1";

    @Column(name = "default_template_id")
    private Long defaultTemplateId;

    @Column(name = "logo_url", length = 500)
    private String logoUrl;

    @Column(name = "stamp_url", length = 500)
    private String stampUrl;

    @Column(name = "default_thermal_printer", length = 100)
    private String defaultThermalPrinter;

    @Column(name = "default_a4_printer", length = 100)
    private String defaultA4Printer;

    @Column(name = "bank_details", columnDefinition = "TEXT")
    private String bankDetails;

    @Column(name = "design_config_json", columnDefinition = "TEXT")
    private String designConfigJson;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean active = true;

    @Column(name = "is_default", nullable = false)
    @Builder.Default
    private Boolean defaultRegister = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
        if (active == null) active = true;
        if (defaultRegister == null) defaultRegister = false;
        if (tvaSubject == null) tvaSubject = false;
        if (taxRegime == null) taxRegime = "IFU";
        if (defaultTvaRate == null) defaultTvaRate = new BigDecimal("19.00");
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = Instant.now();
    }
}
