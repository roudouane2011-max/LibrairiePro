package com.librairiepro.zakat;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "zakat_settings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ZakatSettings {

    @Id
    @Builder.Default
    private Long id = 1L;

    @Column(name = "nisab_gold_grams", nullable = false, precision = 10, scale = 3)
    private BigDecimal nisabGoldGrams;

    @Column(name = "gold_price_per_gram", nullable = false, precision = 12, scale = 2)
    private BigDecimal goldPricePerGram;

    @Column(name = "silver_price_per_gram", nullable = false, precision = 12, scale = 2)
    private BigDecimal silverPricePerGram;

    @Column(name = "nisab_basis", nullable = false, length = 10)
    private String nisabBasis;

    @Column(name = "zakat_rate", nullable = false, precision = 5, scale = 4)
    private BigDecimal zakatRate;

    @Column(name = "count_inventory", nullable = false)
    private Boolean countInventory;

    @Column(name = "count_receivables", nullable = false)
    private Boolean countReceivables;

    @Column(name = "count_cash", nullable = false)
    private Boolean countCash;

    @Column(name = "count_supplier_debts", nullable = false)
    private Boolean countSupplierDebts;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        if (updatedAt == null) updatedAt = Instant.now();
        if (nisabGoldGrams == null) nisabGoldGrams = new BigDecimal("85");
        if (goldPricePerGram == null) goldPricePerGram = BigDecimal.ZERO;
        if (silverPricePerGram == null) silverPricePerGram = BigDecimal.ZERO;
        if (nisabBasis == null) nisabBasis = "GOLD";
        if (zakatRate == null) zakatRate = new BigDecimal("0.0250");
        if (countInventory == null) countInventory = true;
        if (countReceivables == null) countReceivables = true;
        if (countCash == null) countCash = true;
        if (countSupplierDebts == null) countSupplierDebts = true;
    }
}
