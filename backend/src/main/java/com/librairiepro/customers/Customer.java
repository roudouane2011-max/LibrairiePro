package com.librairiepro.customers;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "customers")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Customer {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(length = 30, unique = true)
    private String code;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(name = "name_ar", length = 200)
    private String nameAr;

    @Column(length = 30)  private String phone;
    @Column(length = 100) private String email;
    @Column(length = 500) private String address;
    @Column(length = 100) private String city;
    @Column(length = 30)  private String nif;
    @Column(length = 30)  private String rc;
    @Column(length = 1000) private String notes;

    @Column(name = "credit_limit", nullable = false, precision = 12, scale = 2)
    private BigDecimal creditLimit;

    @Column(name = "current_debt", nullable = false, precision = 12, scale = 2)
    private BigDecimal currentDebt;

    @Column(name = "customer_type", nullable = false, length = 20)
    private String customerType;

    @Column(nullable = false) private Boolean active;

    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
        if (active == null) active = true;
        if (creditLimit == null) creditLimit = BigDecimal.ZERO;
        if (currentDebt == null) currentDebt = BigDecimal.ZERO;
        if (customerType == null) customerType = "RETAIL";
    }
    @PreUpdate void preUpdate() { updatedAt = Instant.now(); }
}
