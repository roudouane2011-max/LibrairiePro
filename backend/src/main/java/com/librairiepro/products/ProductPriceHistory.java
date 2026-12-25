package com.librairiepro.products;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "product_price_history")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductPriceHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(name = "changed_at", nullable = false, updatable = false)
    private Instant changedAt;

    @Column(name = "changed_by", length = 100)
    private String changedBy;

    @Column(name = "old_cost_price", precision = 12, scale = 2)
    private BigDecimal oldCostPrice;

    @Column(name = "new_cost_price", precision = 12, scale = 2)
    private BigDecimal newCostPrice;

    @Column(name = "old_sale_price", precision = 12, scale = 2)
    private BigDecimal oldSalePrice;

    @Column(name = "new_sale_price", precision = 12, scale = 2)
    private BigDecimal newSalePrice;

    @Column(name = "old_wholesale_price", precision = 12, scale = 2)
    private BigDecimal oldWholesalePrice;

    @Column(name = "new_wholesale_price", precision = 12, scale = 2)
    private BigDecimal newWholesalePrice;

    @Column(name = "old_super_wholesale_price", precision = 12, scale = 2)
    private BigDecimal oldSuperWholesalePrice;

    @Column(name = "new_super_wholesale_price", precision = 12, scale = 2)
    private BigDecimal newSuperWholesalePrice;

    @Column(name = "old_demi_wholesale_price", precision = 12, scale = 2)
    private BigDecimal oldDemiWholesalePrice;

    @Column(name = "new_demi_wholesale_price", precision = 12, scale = 2)
    private BigDecimal newDemiWholesalePrice;

    @Column(name = "old_box_price", precision = 12, scale = 2)
    private BigDecimal oldBoxPrice;

    @Column(name = "new_box_price", precision = 12, scale = 2)
    private BigDecimal newBoxPrice;

    @Column(length = 255)
    private String reason;

    @PrePersist
    void prePersist() {
        if (changedAt == null) changedAt = Instant.now();
    }
}
