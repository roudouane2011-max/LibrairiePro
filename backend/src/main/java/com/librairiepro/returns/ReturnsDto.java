package com.librairiepro.returns;

import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public class ReturnsDto {

    // --- Sale returns ---

    public record SaleReturnItemRequest(
            @NotNull Long productId,
            String productName,
            @NotNull BigDecimal quantity,
            @NotNull BigDecimal unitPrice,
            BigDecimal taxRate
    ) {}

    public record CreateSaleReturnRequest(
            @NotNull Long saleId,
            List<SaleReturnItemRequest> items,
            String refundMethod,
            String reason
    ) {}

    public record SaleReturnItemResponse(
            Long id, Long productId, String productName,
            BigDecimal quantity, BigDecimal unitPrice, BigDecimal taxRate, BigDecimal lineTotal
    ) {}

    public record SaleReturnResponse(
            Long id, String returnNumber,
            Long saleId, String saleNumber,
            Long customerId, String customerName,
            BigDecimal subtotal, BigDecimal taxAmount, BigDecimal total,
            String refundMethod, String reason,
            List<SaleReturnItemResponse> items,
            Instant createdAt
    ) {}

    // --- Purchase returns ---

    public record PurchaseReturnItemRequest(
            @NotNull Long productId,
            String productName,
            @NotNull BigDecimal quantity,
            @NotNull BigDecimal unitCost
    ) {}

    public record CreatePurchaseReturnRequest(
            Long poId,
            @NotNull Long supplierId,
            List<PurchaseReturnItemRequest> items,
            String reason
    ) {}

    public record PurchaseReturnItemResponse(
            Long id, Long productId, String productName,
            BigDecimal quantity, BigDecimal unitCost, BigDecimal lineTotal
    ) {}

    public record PurchaseReturnResponse(
            Long id, String returnNumber,
            Long poId, String poNumber,
            Long supplierId, String supplierName,
            BigDecimal total, String reason,
            List<PurchaseReturnItemResponse> items,
            Instant createdAt
    ) {}

    // --- Customer payments ---

    public record CustomerPaymentRequest(
            @NotNull Long customerId,
            Long saleId,
            @NotNull BigDecimal amount,
            String paymentMethod,
            String reference,
            String notes
    ) {}

    public record CustomerPaymentResponse(
            Long id, Long customerId, String customerName,
            Long saleId, String saleNumber,
            BigDecimal amount, String paymentMethod,
            String reference, String notes, Instant paidAt
    ) {}
}
