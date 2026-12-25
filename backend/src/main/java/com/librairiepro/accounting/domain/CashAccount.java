package com.librairiepro.accounting.domain;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "cash_accounts")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CashAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String type = "CASH"; // CASH, BANK, CCP

    @Column(name = "account_code", nullable = false, length = 20)
    private String accountCode;

    @Column(name = "account_number", length = 50)
    private String accountNumber;

    @Column(name = "current_balance", nullable = false, precision = 14, scale = 2)
    @Builder.Default
    private BigDecimal currentBalance = BigDecimal.ZERO;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean active = true;

    @Column(name = "commercial_register_id")
    private Long commercialRegisterId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) createdAt = Instant.now();
        if (currentBalance == null) currentBalance = BigDecimal.ZERO;
        if (active == null) active = true;
        if (type == null) type = "CASH";
    }
}
