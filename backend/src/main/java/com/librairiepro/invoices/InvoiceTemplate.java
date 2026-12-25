package com.librairiepro.invoices;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "invoice_templates")
@Getter @Setter @NoArgsConstructor
public class InvoiceTemplate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(name = "paper_size", nullable = false, length = 20)
    private String paperSize = "80mm"; // "80mm", "58mm", "A4", "A5", "CUSTOM"

    @Column(name = "commercial_register_id")
    private Long commercialRegisterId;

    @Column(name = "doc_type", nullable = false, length = 30)
    private String docType = "ALL"; // "ALL", "SALE", "PROFORMA", "BL"

    @Column(name = "is_active", nullable = false)
    private Boolean active = true;

    @Column(name = "is_default", nullable = false)
    private Boolean defaultTemplate = false;

    @Column(name = "is_system", nullable = false)
    private Boolean systemTemplate = false;

    @Column(nullable = false)
    private Integer version = 1;

    @Column(name = "config_json", nullable = false, columnDefinition = "TEXT")
    private String configJson;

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
        if (defaultTemplate == null) defaultTemplate = false;
        if (systemTemplate == null) systemTemplate = false;
        if (version == null) version = 1;
        if (docType == null) docType = "ALL";
        if (paperSize == null) paperSize = "80mm";
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = Instant.now();
    }
}
