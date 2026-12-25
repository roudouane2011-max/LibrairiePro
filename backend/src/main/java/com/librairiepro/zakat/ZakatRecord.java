package com.librairiepro.zakat;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "zakat_records")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ZakatRecord {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "record_year", nullable = false, length = 20)
    private String recordYear;

    @Column(name = "calculation_date", nullable = false)
    private LocalDate calculationDate;

    @Column(name = "inventory_value", nullable = false, precision = 14, scale = 2)
    private BigDecimal inventoryValue;

    @Column(name = "receivables_value", nullable = false, precision = 14, scale = 2)
    private BigDecimal receivablesValue;

    @Column(name = "cash_value", nullable = false, precision = 14, scale = 2)
    private BigDecimal cashValue;

    @Column(name = "total_assets", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalAssets;

    @Column(name = "supplier_debts", nullable = false, precision = 14, scale = 2)
    private BigDecimal supplierDebts;

    @Column(name = "total_liabilities", nullable = false, precision = 14, scale = 2)
    private BigDecimal totalLiabilities;

    @Column(name = "net_wealth", nullable = false, precision = 14, scale = 2)
    private BigDecimal netWealth;

    @Column(name = "nisab_value", nullable = false, precision = 14, scale = 2)
    private BigDecimal nisabValue;

    @Column(name = "is_above_nisab", nullable = false)
    private Boolean isAboveNisab;

    @Column(name = "zakat_due", nullable = false, precision = 14, scale = 2)
    private BigDecimal zakatDue;

    @Column(name = "zakat_paid", nullable = false, precision = 14, scale = 2)
    private BigDecimal zakatPaid;

    @Column(name = "payment_date")
    private LocalDate paymentDate;

    @Column(name = "payment_notes", length = 1000)
    private String paymentNotes;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
        if (calculationDate == null) calculationDate = LocalDate.now();
        if (status == null) status = "DRAFT";
        if (isAboveNisab == null) isAboveNisab = false;
    }

    @PreUpdate
    void preUpdate() { updatedAt = Instant.now(); }
}
