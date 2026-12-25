package com.librairiepro.accounting.domain;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "chart_of_accounts")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_code", nullable = false, unique = true, length = 20)
    private String accountCode;

    @Column(name = "name_ar", nullable = false, length = 200)
    private String nameAr;

    @Column(name = "name_fr", nullable = false, length = 200)
    private String nameFr;

    @Column(name = "account_class", nullable = false)
    private Integer accountClass;

    @Column(name = "parent_code", length = 20)
    private String parentCode;

    @Column(name = "normal_balance", nullable = false, length = 10)
    @Builder.Default
    private String normalBalance = "DEBIT"; // "DEBIT" or "CREDIT"

    @Column(name = "allow_reconciliation", nullable = false)
    @Builder.Default
    private Boolean allowReconciliation = false;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
        if (normalBalance == null) normalBalance = "DEBIT";
        if (active == null) active = true;
        if (allowReconciliation == null) allowReconciliation = false;
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = Instant.now();
    }
}
