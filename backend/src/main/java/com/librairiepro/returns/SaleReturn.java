package com.librairiepro.returns;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "sale_returns")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class SaleReturn {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "return_number", nullable = false, unique = true, length = 30)
    private String returnNumber;

    @Column(name = "sale_id", nullable = false)
    private Long saleId;

    @Column(name = "customer_id")
    private Long customerId;

    @Column(name = "user_id")
    private Long userId;

    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal subtotal;
    @Column(name = "tax_amount", nullable = false, precision = 12, scale = 2) private BigDecimal taxAmount;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal total;

    @Column(name = "refund_method", nullable = false, length = 20)
    private String refundMethod;

    @Column(length = 500) private String reason;

    @Column(name = "accounting_posted", nullable = false)
    @Builder.Default
    private Boolean accountingPosted = false;

    @Column(name = "journal_entry_id")
    private Long journalEntryId;

    @Column(name = "commercial_register_id")
    private Long commercialRegisterId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (subtotal == null) subtotal = BigDecimal.ZERO;
        if (taxAmount == null) taxAmount = BigDecimal.ZERO;
        if (total == null) total = BigDecimal.ZERO;
        if (refundMethod == null) refundMethod = "CASH";
    }
}
