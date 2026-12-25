package com.librairiepro.purchases;

import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public class PurchaseDto {

    public record LineRequest(
            Long productId,
            String productName,
            String productSku,
            @NotNull BigDecimal quantityOrdered,
            @NotNull BigDecimal unitCost,
            BigDecimal discount,
            BigDecimal taxRate
    ) {}

    public record CreateRequest(
            @NotNull Long supplierId,
            LocalDate orderDate,
            LocalDate expectedDate,
            List<LineRequest> lines,
            BigDecimal discountAmount,
            String notes
    ) {}

    public record ReceiveLineRequest(
            @NotNull Long lineId,
            @NotNull BigDecimal quantityReceived
    ) {}

    public record ReceiveRequest(
            List<ReceiveLineRequest> lines,
            BigDecimal paidAmount,
            String paymentMethod,
            String notes
    ) {}

    public record PaymentRequest(
            @NotNull Long supplierId,
            Long poId,
            @NotNull BigDecimal amount,
            String paymentMethod,
            String reference,
            String notes
    ) {}

    public record LineResponse(
            Long id, Long productId, String productName, String productSku,
            BigDecimal quantityOrdered, BigDecimal quantityReceived,
            BigDecimal unitCost, BigDecimal discount, BigDecimal taxRate,
            BigDecimal lineTotal
    ) {}

    public record Response(
            Long id, String orderNumber,
            Long supplierId, String supplierName,
            String status,
            LocalDate orderDate, LocalDate expectedDate, Instant receivedDate,
            BigDecimal subtotal, BigDecimal discountAmount, BigDecimal taxAmount,
            BigDecimal total, BigDecimal paidAmount,
            BigDecimal balance,
            String notes,
            List<LineResponse> lines,
            Instant createdAt, Instant updatedAt
    ) {}

    public record PaymentResponse(
            Long id, Long supplierId, String supplierName,
            Long poId, String poNumber,
            BigDecimal amount, String paymentMethod,
            String reference, String notes,
            Instant paidAt
    ) {}
}
