package com.librairiepro.registers;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public class CommercialRegisterDto {

    public record Response(
            Long id,
            String code,
            String tradeName,
            String tradeNameFr,
            String rcNumber,
            String nifNumber,
            String nisNumber,
            String aiNumber,
            String address,
            String city,
            String phone,
            String email,
            String activityDescription,
            String taxRegime,
            Boolean tvaSubject,
            BigDecimal defaultTvaRate,
            String invoiceHeaderText,
            String invoiceFooterText,
            String invoicePrefix,
            Long defaultTemplateId,
            String logoUrl,
            String stampUrl,
            String defaultThermalPrinter,
            String defaultA4Printer,
            String bankDetails,
            String designConfigJson,
            Boolean active,
            Boolean defaultRegister,
            Long transactionCount,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record Request(
            @NotBlank(message = "رمز السجل مطلوب")
            String code,

            @NotBlank(message = "الاسم التجاري مطلوب")
            String tradeName,

            String tradeNameFr,
            String rcNumber,
            String nifNumber,
            String nisNumber,
            String aiNumber,
            String address,
            String city,
            String phone,
            String email,
            String activityDescription,
            String taxRegime,
            Boolean tvaSubject,
            BigDecimal defaultTvaRate,
            String invoiceHeaderText,
            String invoiceFooterText,
            String invoicePrefix,
            Long defaultTemplateId,
            String logoUrl,
            String stampUrl,
            String defaultThermalPrinter,
            String defaultA4Printer,
            String bankDetails,
            String designConfigJson,
            Boolean active,
            Boolean defaultRegister
    ) {
        public Request(
                String code,
                String tradeName,
                String tradeNameFr,
                String rcNumber,
                String nifNumber,
                String nisNumber,
                String aiNumber,
                String address,
                String city,
                String phone,
                String email,
                String activityDescription,
                String taxRegime,
                Boolean tvaSubject,
                BigDecimal defaultTvaRate,
                String invoiceHeaderText,
                String invoiceFooterText,
                Boolean active,
                Boolean defaultRegister
        ) {
            this(code, tradeName, tradeNameFr, rcNumber, nifNumber, nisNumber, aiNumber,
                 address, city, phone, email, activityDescription, taxRegime, tvaSubject, defaultTvaRate,
                 invoiceHeaderText, invoiceFooterText, null, null, null, null, null, null, null, null,
                 active, defaultRegister);
        }
    }

    public record HistoricalSummary(
            long unassignedSales,
            long unassignedPurchases,
            long unassignedCustomerPayments,
            long unassignedSupplierPayments,
            long unassignedExpenses,
            long totalUnassigned
    ) {}

    public record UnassignedItem(
            String entityType,
            Long entityId,
            String reference,
            String date,
            String partyName,
            BigDecimal amount,
            String details
    ) {}

    public record AssignHistoricalRequest(
            @NotNull String entityType,
            @NotNull Long entityId,
            @NotNull Long registerId,
            String notes
    ) {}

    public record BatchAssignHistoricalRequest(
            @NotNull String entityType,
            @NotNull List<Long> entityIds,
            @NotNull Long registerId,
            String notes
    ) {}
}
