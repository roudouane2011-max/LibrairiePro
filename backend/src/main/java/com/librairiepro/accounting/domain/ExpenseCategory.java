package com.librairiepro.accounting.domain;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "expense_categories")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ExpenseCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name_ar", nullable = false, unique = true, length = 100)
    private String nameAr;

    @Column(name = "name_fr", length = 100)
    private String nameFr;

    @Column(name = "account_code", nullable = false, length = 20)
    private String accountCode;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean active = true;

    @PrePersist
    void prePersist() {
        if (active == null) active = true;
    }
}
