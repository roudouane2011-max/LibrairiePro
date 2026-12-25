package com.librairiepro.invoices;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "invoice_sequences", uniqueConstraints = {
        @UniqueConstraint(name = "uq_register_doctype_year", columnNames = { "commercial_register_id", "doc_type",
                "seq_year" })
})
@Getter
@Setter
@NoArgsConstructor
public class InvoiceSequence {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "commercial_register_id", nullable = false)
    private Long commercialRegisterId;

    @Column(name = "doc_type", nullable = false, length = 20)
    private String docType; // "FV", "PF", "BL"

    @Column(name = "seq_year", nullable = false)
    private Integer year;

    @Column(name = "last_number", nullable = false)
    private Long lastNumber = 0L;

    @Column(nullable = false, length = 30)
    private String prefix = "R1";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public InvoiceSequence(Long commercialRegisterId, String docType, Integer year, String prefix) {
        this.commercialRegisterId = commercialRegisterId;
        this.docType = docType;
        this.year = year;
        this.prefix = prefix;
        this.lastNumber = 0L;
    }

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        if (createdAt == null)
            createdAt = now;
        if (updatedAt == null)
            updatedAt = now;
        if (lastNumber == null)
            lastNumber = 0L;
        if (prefix == null)
            prefix = "R1";
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = Instant.now();
    }
}
