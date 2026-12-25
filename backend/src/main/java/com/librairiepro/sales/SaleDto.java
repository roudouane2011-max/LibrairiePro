package com.librairiepro.sales;

import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public class SaleDto {

    public record ItemRequest(
            Long productId,
            String productName,
            String productSku,
            @NotNull BigDecimal quantity,
            @NotNull BigDecimal unitPrice,
            BigDecimal discount,
            BigDecimal taxRate
    ) {}

    public record CreateRequest(
            Long customerId,
            List<ItemRequest> items,
            BigDecimal discountAmount,
            String paymentMethod,
            BigDecimal paidAmount,
            String notes,
            Long commercialRegisterId,
            String docType,
            Long templateId
    ) {
        public CreateRequest(
                Long customerId,
                List<ItemRequest> items,
                BigDecimal discountAmount,
                String paymentMethod,
                BigDecimal paidAmount,
                String notes
        ) {
            this(customerId, items, discountAmount, paymentMethod, paidAmount, notes, null, "FV", null);
        }
    }

    public record CancelRequest(
            String reason
    ) {}

    public record ItemResponse(
            Long id, Long productId, String productName, String productSku,
            BigDecimal quantity, BigDecimal unitPrice,
            BigDecimal discount, BigDecimal taxRate, BigDecimal lineTotal
    ) {}

    public record SaleResponse(
            Long id, String saleNumber,
            Long customerId, String customerName,
            BigDecimal subtotal, BigDecimal discountAmount, BigDecimal taxAmount,
            BigDecimal total, BigDecimal paidAmount, BigDecimal changeAmount,
            String paymentMethod, String status, String notes,
            List<ItemResponse> items,
            Long commercialRegisterId,
            String docType,
            Long templateId,
            Integer templateVersion,
            String registerSnapshot,
            String templateSnapshot,
            String customerSnapshot,
            Boolean isCanceled,
            String cancelReason,
            Instant createdAt
    ) {
        public SaleResponse(
                Long id, String saleNumber,
                Long customerId, String customerName,
                BigDecimal subtotal, BigDecimal discountAmount, BigDecimal taxAmount,
                BigDecimal total, BigDecimal paidAmount, BigDecimal changeAmount,
                String paymentMethod, String status, String notes,
                List<ItemResponse> items,
                Instant createdAt
        ) {
            this(id, saleNumber, customerId, customerName, subtotal, discountAmount, taxAmount,
                 total, paidAmount, changeAmount, paymentMethod, status, notes, items,
                 null, "FV", null, 1, null, null, null, false, null, createdAt);
        }
    }

    public record SummaryResponse(
            long totalCount,
            BigDecimal totalSales,
            BigDecimal totalDiscounts,
            BigDecimal totalPaid,
            BigDecimal totalUnpaid,
            long canceledCount
    ) {}
}
