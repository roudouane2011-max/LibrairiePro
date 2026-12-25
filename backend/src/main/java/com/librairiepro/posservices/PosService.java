package com.librairiepro.posservices;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "pos_services")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PosService {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(name = "name_fr", length = 150)
    private String nameFr;

    @Column(nullable = false, length = 50)
    @Builder.Default
    private String category = "OTHER";

    @Column(nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal price = BigDecimal.ZERO;

    @Column(name = "cost_price", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal costPrice = BigDecimal.ZERO;

    @Column(name = "unit_name", nullable = false, length = 50)
    @Builder.Default
    private String unitName = "صفحة";

    @Column(length = 50)
    @Builder.Default
    private String icon = "📄";

    @Column(length = 20)
    @Builder.Default
    private String color = "#2563eb";

    @Column(name = "sort_order", nullable = false)
    @Builder.Default
    private Integer sortOrder = 0;

    @Column(nullable = false)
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
        if (active == null) active = true;
        if (sortOrder == null) sortOrder = 0;
        if (price == null) price = BigDecimal.ZERO;
        if (costPrice == null) costPrice = BigDecimal.ZERO;
        if (category == null || category.isBlank()) category = "OTHER";
        if (unitName == null || unitName.isBlank()) unitName = "صفحة";
        if (icon == null || icon.isBlank()) icon = "📄";
        if (color == null || color.isBlank()) color = "#2563eb";
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = Instant.now();
    }
}
