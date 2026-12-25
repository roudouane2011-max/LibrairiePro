package com.librairiepro.accounting.domain;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "cash_sessions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CashSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "session_number", nullable = false, unique = true, length = 30)
    private String sessionNumber;

    @Column(name = "cash_account_id", nullable = false)
    private Long cashAccountId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "opened_at", nullable = false)
    private Instant openedAt;

    @Column(name = "opening_balance", nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal openingBalance = BigDecimal.ZERO;

    @Column(name = "closed_at")
    private Instant closedAt;

    @Column(name = "total_in", nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal totalIn = BigDecimal.ZERO;

    @Column(name = "total_out", nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal totalOut = BigDecimal.ZERO;

    @Column(name = "expected_balance", nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal expectedBalance = BigDecimal.ZERO;

    @Column(name = "actual_balance", precision = 14, scale = 2)
    private BigDecimal actualBalance;

    @Column(name = "difference_amount", nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal differenceAmount = BigDecimal.ZERO;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "OPEN"; // OPEN, CLOSED

    @Column(name = "closing_notes", length = 500)
    private String closingNotes;

    @Column(name = "journal_entry_id")
    private Long journalEntryId;

    @Column(name = "commercial_register_id")
    private Long commercialRegisterId;

    @PrePersist
    void prePersist() {
        if (openedAt == null) openedAt = Instant.now();
        if (openingBalance == null) openingBalance = BigDecimal.ZERO;
        if (totalIn == null) totalIn = BigDecimal.ZERO;
        if (totalOut == null) totalOut = BigDecimal.ZERO;
        if (expectedBalance == null) expectedBalance = BigDecimal.ZERO;
        if (differenceAmount == null) differenceAmount = BigDecimal.ZERO;
        if (status == null) status = "OPEN";
    }
}
