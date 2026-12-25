package com.librairiepro.accounting.service;

import com.librairiepro.accounting.domain.*;
import com.librairiepro.accounting.dto.AccountingDtos;
import com.librairiepro.accounting.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class PostingService {

    private static final DateTimeFormatter NUM_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final JournalEntryRepository entryRepository;
    private final JournalEntryLineRepository lineRepository;
    private final AccountRepository accountRepository;
    private final FiscalYearRepository fiscalYearRepository;
    private final AccountingPeriodRepository periodRepository;

    public PostingService(JournalEntryRepository entryRepository,
                          JournalEntryLineRepository lineRepository,
                          AccountRepository accountRepository,
                          FiscalYearRepository fiscalYearRepository,
                          AccountingPeriodRepository periodRepository) {
        this.entryRepository = entryRepository;
        this.lineRepository = lineRepository;
        this.accountRepository = accountRepository;
        this.fiscalYearRepository = fiscalYearRepository;
        this.periodRepository = periodRepository;
    }

    /**
     * Atomically validates and posts a double-entry journal entry.
     * Enforces Debit = Credit and checks period lock.
     */
    public JournalEntry postEntry(AccountingDtos.CreateJournalEntryRequest req, Long userId) {
        if (req.lines() == null || req.lines().isEmpty()) {
            throw new IllegalArgumentException("Journal entry must have at least two lines");
        }

        LocalDate entryDate = req.entryDate() == null ? LocalDate.now() : req.entryDate();

        // 1. Verify period is open
        AccountingPeriod period = periodRepository.findByDate(entryDate).orElse(null);
        if (period != null && Boolean.TRUE.equals(period.getClosed())) {
            throw new IllegalStateException("Accounting period is closed for date: " + entryDate);
        }

        FiscalYear fiscalYear = fiscalYearRepository.findByDate(entryDate).orElse(null);
        if (fiscalYear != null && Boolean.TRUE.equals(fiscalYear.getClosed())) {
            throw new IllegalStateException("Fiscal year is closed for date: " + entryDate);
        }

        // 2. Validate accounts and calculate debits/credits
        BigDecimal totalDebit = BigDecimal.ZERO;
        BigDecimal totalCredit = BigDecimal.ZERO;
        List<JournalEntryLine> lines = new ArrayList<>();

        int lineNum = 1;
        for (AccountingDtos.CreateJournalEntryLineRequest lr : req.lines()) {
            BigDecimal debit = lr.debitAmount() == null ? BigDecimal.ZERO : lr.debitAmount().setScale(2, RoundingMode.HALF_UP);
            BigDecimal credit = lr.creditAmount() == null ? BigDecimal.ZERO : lr.creditAmount().setScale(2, RoundingMode.HALF_UP);

            if (debit.signum() == 0 && credit.signum() == 0) {
                continue; // Skip zero line
            }
            if (debit.signum() > 0 && credit.signum() > 0) {
                throw new IllegalArgumentException("A line cannot have both Debit and Credit amounts: " + lr.accountCode());
            }

            Account account = accountRepository.findByAccountCode(lr.accountCode())
                    .orElseThrow(() -> new IllegalArgumentException("Account not found: " + lr.accountCode()));
            if (!Boolean.TRUE.equals(account.getActive())) {
                throw new IllegalStateException("Account is inactive: " + lr.accountCode());
            }

            totalDebit = totalDebit.add(debit);
            totalCredit = totalCredit.add(credit);

            JournalEntryLine line = JournalEntryLine.builder()
                    .accountCode(account.getAccountCode())
                    .lineNumber(lineNum++)
                    .description(lr.description())
                    .debitAmount(debit)
                    .creditAmount(credit)
                    .customerId(lr.customerId())
                    .supplierId(lr.supplierId())
                    .build();
            lines.add(line);
        }

        if (lines.size() < 2) {
            throw new IllegalArgumentException("Journal entry must affect at least two accounts");
        }

        // 3. STRICT BALANCE VERIFICATION: Debit == Credit
        if (totalDebit.compareTo(totalCredit) != 0) {
            throw new IllegalStateException("Journal entry is unbalanced! Total Debit: " + totalDebit
                    + " DZD, Total Credit: " + totalCredit + " DZD (Difference: "
                    + totalDebit.subtract(totalCredit).abs() + " DZD)");
        }

        // 0. Idempotency Check: prevent duplicate posting for same operational source
        if (req.sourceKey() != null && !req.sourceKey().isBlank()) {
            var existing = entryRepository.findBySourceKey(req.sourceKey());
            if (existing.isPresent()) {
                return existing.get();
            }
        }

        // 4. Generate unique entry number
        String entryNum = "JRN-" + entryDate.format(NUM_FMT)
                + "-" + String.format("%04d", (int)(Math.random() * 10000));

        JournalEntry entry = JournalEntry.builder()
                .entryNumber(entryNum)
                .entryDate(entryDate)
                .fiscalYearId(fiscalYear != null ? fiscalYear.getId() : null)
                .periodId(period != null ? period.getId() : null)
                .commercialRegisterId(req.commercialRegisterId())
                .sourceKey(req.sourceKey())
                .entryType(req.entryType() == null ? "MANUAL" : req.entryType())
                .sourceDocument(req.sourceDocument())
                .description(req.description())
                .totalDebit(totalDebit)
                .totalCredit(totalCredit)
                .status("POSTED")
                .reversed(false)
                .createdBy(userId)
                .postedBy(userId)
                .build();

        JournalEntry saved = entryRepository.save(entry);

        for (JournalEntryLine line : lines) {
            line.setJournalEntry(saved);
        }
        lineRepository.saveAll(lines);
        saved.setLines(lines);

        return saved;
    }

    /**
     * Reverses a posted entry by generating an inverse entry.
     *
     * <p>The reversal entry is dated:
     * <ul>
     *   <li>The original entry's date, IF the original period is still open</li>
     *   <li>Otherwise, today's date (with a warning in the description)</li>
     * </ul>
     */
    public JournalEntry reverseEntry(Long entryId, String reason, Long userId) {
        JournalEntry original = entryRepository.findById(entryId)
                .orElseThrow(() -> new IllegalArgumentException("Journal entry not found: " + entryId));

        if ("REVERSED".equals(original.getStatus()) || Boolean.TRUE.equals(original.getReversed())) {
            throw new IllegalStateException("لا يمكن عكس هذا القيد لأنه معكوس بالفعل برقم: " +
                    (original.getReversedByEntryId() != null ? original.getReversedByEntryId() : original.getReversedEntryId()));
        }

        List<JournalEntryLine> originalLines = lineRepository.findByJournalEntryIdOrderByLineNumberAsc(entryId);

        List<AccountingDtos.CreateJournalEntryLineRequest> reversedLines = new ArrayList<>();
        for (JournalEntryLine ol : originalLines) {
            // Swap debit and credit
            reversedLines.add(new AccountingDtos.CreateJournalEntryLineRequest(
                    ol.getAccountCode(),
                    "عكس قيد: " + (ol.getDescription() != null ? ol.getDescription() : original.getDescription()),
                    ol.getCreditAmount(), // was credit -> now debit
                    ol.getDebitAmount(),  // was debit -> now credit
                    ol.getCustomerId(),
                    ol.getSupplierId()
            ));
        }

        // ─── Choose the reversal date ───
        LocalDate reversalDate = LocalDate.now();
        String dateNote = "";
        LocalDate originalDate = original.getEntryDate();

        if (originalDate != null) {
            AccountingPeriod origPeriod = periodRepository.findByDate(originalDate).orElse(null);
            FiscalYear origFiscalYear = fiscalYearRepository.findByDate(originalDate).orElse(null);

            boolean periodOpen = origPeriod == null || !Boolean.TRUE.equals(origPeriod.getClosed());
            boolean yearOpen = origFiscalYear == null || !Boolean.TRUE.equals(origFiscalYear.getClosed());

            if (periodOpen && yearOpen) {
                reversalDate = originalDate;
                dateNote = " (بتاريخ القيد الأصلي)";
            } else {
                dateNote = " (بتاريخ اليوم لأن فترة القيد الأصلي مغلقة)";
            }
        }

        AccountingDtos.CreateJournalEntryRequest revReq = new AccountingDtos.CreateJournalEntryRequest(
                reversalDate,
                "REVERSAL",
                original.getEntryNumber(),
                "عكس القيد رقم " + original.getEntryNumber() + dateNote
                        + (reason != null ? " - سبب: " + reason : ""),
                original.getCommercialRegisterId(),
                "REV-" + original.getId(),
                reversedLines
        );

        JournalEntry reversed = postEntry(revReq, userId);
        reversed.setReversedEntryId(original.getId());
        entryRepository.save(reversed);

        original.setStatus("REVERSED");
        original.setReversed(true);
        original.setReversedByEntryId(reversed.getId());
        original.setReversalReason(reason);
        original.setReversedAt(java.time.Instant.now());
        entryRepository.save(original);

        return reversed;
    }
}

