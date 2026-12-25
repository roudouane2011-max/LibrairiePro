package com.librairiepro.accounting.domain;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "journal_entries")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class JournalEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "entry_number", nullable = false, unique = true, length = 40)
    private String entryNumber;

    @Column(name = "entry_date", nullable = false)
    private LocalDate entryDate;

    @Column(name = "fiscal_year_id")
    private Long fiscalYearId;

    @Column(name = "period_id")
    private Long periodId;

    @Column(name = "entry_type", nullable = false, length = 30)
    private String entryType; // SALE, PURCHASE, PAYMENT, RECEIPT, EXPENSE, RETURN, MANUAL, CLOSING

    @Column(name = "source_document", length = 50)
    private String sourceDocument;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(name = "total_debit", nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal totalDebit = BigDecimal.ZERO;

    @Column(name = "total_credit", nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal totalCredit = BigDecimal.ZERO;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "POSTED"; // DRAFT, POSTED, REVERSED

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "posted_by")
    private Long postedBy;

    @Column(name = "posted_at", nullable = false)
    private Instant postedAt;

    @Column(name = "commercial_register_id")
    private Long commercialRegisterId;

    @Column(name = "source_key", length = 100)
    private String sourceKey;

    @Column(name = "is_reversed", nullable = false)
    @Builder.Default
    private Boolean reversed = false;

    @Column(name = "reversed_entry_id")
    private Long reversedEntryId;

    @Column(name = "reversed_by_entry_id")
    private Long reversedByEntryId;

    @Column(name = "reversal_reason", length = 500)
    private String reversalReason;

    @Column(name = "reversed_at")
    private Instant reversedAt;

    @OneToMany(mappedBy = "journalEntry", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    private List<JournalEntryLine> lines = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (postedAt == null) postedAt = now;
        if (status == null) status = "POSTED";
        if (totalDebit == null) totalDebit = BigDecimal.ZERO;
        if (totalCredit == null) totalCredit = BigDecimal.ZERO;
        if (entryDate == null) entryDate = LocalDate.now();
    }
}
