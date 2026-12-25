package com.librairiepro.zakat;

import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public class ZakatDtos {

    public record SettingsDto(
            BigDecimal nisabGoldGrams,
            BigDecimal goldPricePerGram,
            BigDecimal silverPricePerGram,
            String nisabBasis,
            BigDecimal zakatRate,
            Boolean countInventory,
            Boolean countReceivables,
            Boolean countCash,
            Boolean countSupplierDebts,
            Instant updatedAt
    ) {}

    public record UpdateSettingsRequest(
            BigDecimal nisabGoldGrams,
            BigDecimal goldPricePerGram,
            BigDecimal silverPricePerGram,
            String nisabBasis,
            BigDecimal zakatRate,
            Boolean countInventory,
            Boolean countReceivables,
            Boolean countCash,
            Boolean countSupplierDebts
    ) {}

    public record InventoryItemDto(
            Long productId, String name, String sku,
            BigDecimal quantity, BigDecimal costPrice, BigDecimal salePrice,
            BigDecimal costValue, BigDecimal saleValue
    ) {}

    public record EstimateDto(
            BigDecimal inventoryValue,
            BigDecimal receivablesValue,
            BigDecimal cashValue,
            BigDecimal totalAssets,
            BigDecimal supplierDebts,
            BigDecimal totalLiabilities,
            BigDecimal netWealth,
            BigDecimal nisabValue,
            BigDecimal nisabBasisValue,
            String nisabBasis,
            Boolean isAboveNisab,
            BigDecimal zakatDue,
            List<InventoryItemDto> inventoryItems,
            Integer productCount
    ) {}

    public record CreateRecordRequest(
            String recordYear,
            LocalDate calculationDate,
            BigDecimal cashValue
    ) {}

    public record PaymentRequest(
            @NotNull BigDecimal amount,
            LocalDate paymentDate,
            String notes
    ) {}

    public record RecordDto(
            Long id, String recordYear, LocalDate calculationDate,
            BigDecimal inventoryValue, BigDecimal receivablesValue, BigDecimal cashValue,
            BigDecimal totalAssets, BigDecimal supplierDebts, BigDecimal totalLiabilities,
            BigDecimal netWealth, BigDecimal nisabValue, Boolean isAboveNisab,
            BigDecimal zakatDue, BigDecimal zakatPaid, LocalDate paymentDate,
            String paymentNotes, String status, Instant createdAt
    ) {}
}
