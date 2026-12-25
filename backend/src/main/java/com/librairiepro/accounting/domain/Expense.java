package com.librairiepro.accounting.domain;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "expenses")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Expense {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "expense_number", nullable = false, unique = true, length = 30)
    private String expenseNumber;

    @Column(name = "expense_date", nullable = false)
    private LocalDate expenseDate;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private ExpenseCategory category;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    @Column(name = "payment_method", nullable = false, length = 20)
    @Builder.Default
    private String paymentMethod = "CASH"; // CASH, BANK, CCP

    @Column(name = "cash_account_id")
    private Long cashAccountId;

    @Column(length = 200)
    private String beneficiary;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(name = "receipt_reference", length = 100)
    private String receiptReference;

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
        if (expenseDate == null) expenseDate = LocalDate.now();
        if (paymentMethod == null) paymentMethod = "CASH";
    }
}
