package com.librairiepro.accounting.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public class AccountingDtos {

    // === Account DTOs ===
    public record AccountDto(
            Long id,
            String accountCode,
            String nameAr,
            String nameFr,
            Integer accountClass,
            String parentCode,
            String normalBalance,
            Boolean allowReconciliation,
            Boolean active,
            Instant createdAt
    ) {}

    public record CreateAccountRequest(
            String accountCode,
            String nameAr,
            String nameFr,
            Integer accountClass,
            String parentCode,
            String normalBalance,
            Boolean allowReconciliation
    ) {}

    // === Journal Entry DTOs ===
    public record JournalEntryLineDto(
            Long id,
            String accountCode,
            String accountNameAr,
            Integer lineNumber,
            String description,
            BigDecimal debitAmount,
            BigDecimal creditAmount,
            Long customerId,
            String customerName,
            Long supplierId,
            String supplierName
    ) {}

    public record JournalEntryDto(
            Long id,
            String entryNumber,
            LocalDate entryDate,
            Long fiscalYearId,
            Long periodId,
            String entryType,
            String sourceDocument,
            String description,
            BigDecimal totalDebit,
            BigDecimal totalCredit,
            String status,
            Long commercialRegisterId,
            String sourceKey,
            Boolean reversed,
            Long reversedByEntryId,
            String reversalReason,
            Instant reversedAt,
            Long createdBy,
            Instant postedAt,
            Long reversedEntryId,
            List<JournalEntryLineDto> lines
    ) {}

    public record CreateJournalEntryLineRequest(
            String accountCode,
            String description,
            BigDecimal debitAmount,
            BigDecimal creditAmount,
            Long customerId,
            Long supplierId
    ) {}

    public record CreateJournalEntryRequest(
            LocalDate entryDate,
            String entryType,
            String sourceDocument,
            String description,
            Long commercialRegisterId,
            String sourceKey,
            List<CreateJournalEntryLineRequest> lines
    ) {
        public CreateJournalEntryRequest(
                LocalDate entryDate,
                String entryType,
                String sourceDocument,
                String description,
                List<CreateJournalEntryLineRequest> lines
        ) {
            this(entryDate, entryType, sourceDocument, description, null, null, lines);
        }
    }

    // === Cash & Sessions DTOs ===
    public record CashAccountDto(
            Long id,
            String name,
            String type,
            String accountCode,
            String accountNumber,
            BigDecimal currentBalance,
            Boolean active,
            Long commercialRegisterId
    ) {}

    public record CashSessionDto(
            Long id,
            String sessionNumber,
            Long cashAccountId,
            String cashAccountName,
            Long userId,
            String userName,
            Instant openedAt,
            BigDecimal openingBalance,
            Instant closedAt,
            BigDecimal totalIn,
            BigDecimal totalOut,
            BigDecimal expectedBalance,
            BigDecimal actualBalance,
            BigDecimal differenceAmount,
            String status,
            String closingNotes,
            Long commercialRegisterId
    ) {}

    public record OpenSessionRequest(
            Long cashAccountId,
            BigDecimal openingBalance,
            Long commercialRegisterId
    ) {
        public OpenSessionRequest(Long cashAccountId, BigDecimal openingBalance) {
            this(cashAccountId, openingBalance, null);
        }
    }

    public record CloseSessionRequest(
            BigDecimal actualBalance,
            String closingNotes
    ) {}

    public record CashTxDto(
            Long id,
            String txNumber,
            Long cashAccountId,
            String cashAccountName,
            Long sessionId,
            String type,
            BigDecimal amount,
            BigDecimal balanceAfter,
            String sourceType,
            Long sourceId,
            String reference,
            String notes,
            Instant createdAt,
            Long commercialRegisterId
    ) {}

    public record CreateCashTxRequest(
            Long cashAccountId,
            String type,
            BigDecimal amount,
            String reference,
            String notes,
            Long commercialRegisterId
    ) {
        public CreateCashTxRequest(Long cashAccountId, String type, BigDecimal amount, String reference, String notes) {
            this(cashAccountId, type, amount, reference, notes, null);
        }
    }

    // === Expenses DTOs ===
    public record ExpenseCategoryDto(
            Long id,
            String nameAr,
            String nameFr,
            String accountCode,
            Boolean active
    ) {}

    public record ExpenseDto(
            Long id,
            String expenseNumber,
            LocalDate expenseDate,
            Long categoryId,
            String categoryNameAr,
            BigDecimal amount,
            String paymentMethod,
            Long cashAccountId,
            String cashAccountName,
            String beneficiary,
            String description,
            String receiptReference,
            Long journalEntryId,
            Instant createdAt,
            Long commercialRegisterId
    ) {}

    public record CreateExpenseRequest(
            LocalDate expenseDate,
            Long categoryId,
            BigDecimal amount,
            String paymentMethod,
            Long cashAccountId,
            String beneficiary,
            String description,
            String receiptReference,
            Long commercialRegisterId
    ) {
        public CreateExpenseRequest(
                LocalDate expenseDate,
                Long categoryId,
                BigDecimal amount,
                String paymentMethod,
                Long cashAccountId,
                String beneficiary,
                String description,
                String receiptReference
        ) {
            this(expenseDate, categoryId, amount, paymentMethod, cashAccountId, beneficiary, description, receiptReference, null);
        }
    }

    // === Reports DTOs ===
    public record TrialBalanceRow(
            String accountCode,
            String accountNameAr,
            String accountNameFr,
            Integer accountClass,
            BigDecimal openingDebit,
            BigDecimal openingCredit,
            BigDecimal periodDebit,
            BigDecimal periodCredit,
            BigDecimal endingDebit,
            BigDecimal endingCredit
    ) {}

    public record TrialBalanceDto(
            LocalDate fromDate,
            LocalDate toDate,
            List<TrialBalanceRow> rows,
            BigDecimal totalOpeningDebit,
            BigDecimal totalOpeningCredit,
            BigDecimal totalPeriodDebit,
            BigDecimal totalPeriodCredit,
            BigDecimal totalEndingDebit,
            BigDecimal totalEndingCredit,
            boolean isBalanced
    ) {}

    public record GeneralLedgerLine(
            LocalDate entryDate,
            String entryNumber,
            String sourceDocument,
            String description,
            BigDecimal debitAmount,
            BigDecimal creditAmount,
            BigDecimal runningBalance
    ) {}

    public record GeneralLedgerDto(
            String accountCode,
            String accountNameAr,
            String accountNameFr,
            BigDecimal openingBalance,
            List<GeneralLedgerLine> lines,
            BigDecimal totalDebit,
            BigDecimal totalCredit,
            BigDecimal closingBalance
    ) {}

    public record IncomeStatementSection(
            String sectionTitle,
            List<AccountSummaryRow> rows,
            BigDecimal sectionTotal
    ) {}

    public record AccountSummaryRow(
            String accountCode,
            String accountName,
            BigDecimal amount
    ) {}

    public record IncomeStatementDto(
            LocalDate fromDate,
            LocalDate toDate,
            BigDecimal totalRevenue,
            BigDecimal totalCogs,
            BigDecimal grossMargin,
            BigDecimal totalOperatingExpenses,
            BigDecimal operatingProfit,
            BigDecimal netProfit
    ) {}

    public record BalanceSheetDto(
            LocalDate asOfDate,
            BigDecimal totalAssets,
            BigDecimal totalLiabilities,
            BigDecimal totalEquity,
            BigDecimal difference
    ) {}

    public record TierStatementLine(
            LocalDate date,
            String entryNumber,
            String sourceDocument,
            String description,
            BigDecimal debit,
            BigDecimal credit,
            BigDecimal runningBalance
    ) {}

    public record TierStatementDto(
            Long tierId,
            String tierName,
            String tierType, // CUSTOMER or SUPPLIER
            BigDecimal openingBalance,
            List<TierStatementLine> lines,
            BigDecimal totalDebit,
            BigDecimal totalCredit,
            BigDecimal closingBalance
    ) {}
}
