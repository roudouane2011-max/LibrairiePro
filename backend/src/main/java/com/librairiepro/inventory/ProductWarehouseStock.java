package com.librairiepro.inventory;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "product_warehouse_stocks", uniqueConstraints = {
        @UniqueConstraint(name = "uq_product_warehouse", columnNames = {"product_id", "warehouse_id"})
})
@Getter
@Setter
@Builder
public class ProductWarehouseStock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(name = "warehouse_id", nullable = false)
    private Long warehouseId;

    @Column(nullable = false, precision = 12, scale = 3)
    private BigDecimal quantity;

    @Column(name = "min_stock", nullable = false, precision = 12, scale = 3)
    private BigDecimal minStock;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public ProductWarehouseStock() {}

    public ProductWarehouseStock(Long id, Long productId, Long warehouseId,
                                 BigDecimal quantity, BigDecimal minStock, Instant updatedAt) {
        this.id = id;
        this.productId = productId;
        this.warehouseId = warehouseId;
        this.quantity = quantity;
        this.minStock = minStock;
        this.updatedAt = updatedAt;
    }

    @PrePersist
    void prePersist() {
        if (quantity == null) quantity = BigDecimal.ZERO;
        if (minStock == null) minStock = BigDecimal.ZERO;
        if (updatedAt == null) updatedAt = Instant.now();
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = Instant.now();
    }
}
