package com.librairiepro.inventory;

import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;

public class InventoryDto {

    public record MovementResponse(
            Long id, Long productId, String productName, String productSku,
            Long warehouseId, String warehouseName,
            MovementType movementType, BigDecimal quantity,
            BigDecimal stockBefore, BigDecimal stockAfter,
            BigDecimal unitCost, String reference, String notes,
            Instant createdAt
    ) {
        public MovementResponse(Long id, Long productId, String productName, String productSku,
                                MovementType movementType, BigDecimal quantity,
                                BigDecimal stockBefore, BigDecimal stockAfter,
                                BigDecimal unitCost, String reference, String notes,
                                Instant createdAt) {
            this(id, productId, productName, productSku, null, null,
                 movementType, quantity, stockBefore, stockAfter, unitCost, reference, notes, createdAt);
        }
    }

    public record AdjustRequest(
            @NotNull Long productId,
            Long warehouseId,
            @NotNull BigDecimal newQuantity,
            String reason,
            String notes
    ) {
        public AdjustRequest(Long productId, BigDecimal newQuantity, String reason, String notes) {
            this(productId, null, newQuantity, reason, notes);
        }
    }

    public record AdjustDeltaRequest(
            @NotNull Long productId,
            Long warehouseId,
            @NotNull BigDecimal delta,
            String reason,
            String notes
    ) {
        public AdjustDeltaRequest(Long productId, BigDecimal delta, String reason, String notes) {
            this(productId, null, delta, reason, notes);
        }
    }

    public record InventorySummaryResponse(
            long totalItems,
            BigDecimal totalQuantity,
            BigDecimal totalCostValuation,
            BigDecimal totalSaleValuation,
            Long warehouseId,
            String warehouseName
    ) {}
}
