package com.librairiepro.accounting.domain;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "cash_transactions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CashTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tx_number", nullable = false, unique = true, length = 30)
    private String txNumber;

    @Column(name = "cash_account_id", nullable = false)
    private Long cashAccountId;

    @Column(name = "session_id")
    private Long sessionId;

    @Column(nullable = false, length = 20)
    private String type; // RECEIPT, PAYMENT, TRANSFER_IN, TRANSFER_OUT, ADJUSTMENT

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @Column(name = "balance_after", nullable = false, precision = 14, scale = 2)
    private BigDecimal balanceAfter;

    @Column(name = "source_type", length = 30)
    private String sourceType; // SALE, CUSTOMER_DEBT, SUPPLIER_PAYMENT, EXPENSE, MANUAL

    @Column(name = "source_id")
    private Long sourceId;

    @Column(length = 100)
    private String reference;

    @Column(length = 500)
    private String notes;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "journal_entry_id")
    private Long journalEntryId;

    @Column(name = "commercial_register_id")
    private Long commercialRegisterId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) createdAt = Instant.now();
        if (amount == null) amount = BigDecimal.ZERO;
        if (balanceAfter == null) balanceAfter = BigDecimal.ZERO;
    }
}
