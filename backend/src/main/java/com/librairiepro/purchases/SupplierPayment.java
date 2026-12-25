package com.librairiepro.purchases;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "supplier_payments")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SupplierPayment {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "supplier_id", nullable = false)
    private Long supplierId;

    @Column(name = "po_id")
    private Long poId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "payment_method", nullable = false, length = 20)
    private String paymentMethod;

    @Column(length = 100)
    private String reference;

    @Column(length = 500)
    private String notes;

    @Column(name = "paid_at", nullable = false, updatable = false)
    private Instant paidAt;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "journal_entry_id")
    private Long journalEntryId;

    @Column(name = "commercial_register_id")
    private Long commercialRegisterId;

    @PrePersist
    void prePersist() {
        if (paidAt == null) paidAt = Instant.now();
        if (paymentMethod == null) paymentMethod = "CASH";
    }
}
