package com.librairiepro.accounting.service;

import com.librairiepro.accounting.domain.AccountingPeriod;
import com.librairiepro.accounting.domain.FiscalYear;
import com.librairiepro.accounting.domain.JournalEntry;
import com.librairiepro.accounting.dto.AccountingDtos;
import com.librairiepro.accounting.repository.AccountingPeriodRepository;
import com.librairiepro.accounting.repository.FiscalYearRepository;
import com.librairiepro.accounting.repository.JournalEntryLineRepository;
import com.librairiepro.accounting.repository.JournalEntryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class FiscalYearService {

    private static final Logger log = LoggerFactory.getLogger(FiscalYearService.class);

    private final FiscalYearRepository fiscalYearRepository;
    private final AccountingPeriodRepository periodRepository;
    private final JournalEntryRepository entryRepository;
    private final JournalEntryLineRepository lineRepository;
    private final PostingService postingService;

    public FiscalYearService(FiscalYearRepository fiscalYearRepository,
                             AccountingPeriodRepository periodRepository,
                             JournalEntryRepository entryRepository,
                             JournalEntryLineRepository lineRepository,
                             PostingService postingService) {
        this.fiscalYearRepository = fiscalYearRepository;
        this.periodRepository = periodRepository;
        this.entryRepository = entryRepository;
        this.lineRepository = lineRepository;
        this.postingService = postingService;
    }

    @Transactional(readOnly = true)
    public List<FiscalYear> listYears() {
        return fiscalYearRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<AccountingPeriod> listPeriods(Long fiscalYearId) {
        return periodRepository.findByFiscalYearIdOrderByPeriodNumberAsc(fiscalYearId);
    }

    // ═══════════════════════════════════════════════════════════════
    //  CLOSE PERIOD — with balance check
    // ═══════════════════════════════════════════════════════════════

    public AccountingPeriod closePeriod(Long periodId, Long userId) {
        AccountingPeriod p = periodRepository.findById(periodId)
                .orElseThrow(() -> new IllegalArgumentException("Period not found: " + periodId));

        if (Boolean.TRUE.equals(p.getClosed())) {
            throw new IllegalStateException("الفترة مغلقة مسبقاً");
        }

        // Check that the fiscal year is still open
        FiscalYear fy = fiscalYearRepository.findById(p.getFiscalYear().getId())
                .orElseThrow(() -> new IllegalStateException("Fiscal year not found"));
        if (Boolean.TRUE.equals(fy.getClosed())) {
            throw new IllegalStateException("لا يمكن إغلاق فترة في سنة مالية مغلقة");
        }

        // Verify all journal entries in this period are balanced
        List<Object[]> unbalanced = lineRepository.findUnbalancedEntriesInPeriod(p.getStartDate(), p.getEndDate());
        if (unbalanced != null && !unbalanced.isEmpty()) {
            StringBuilder sb = new StringBuilder("لا يمكن إغلاق الفترة: توجد قيود غير متوازنة:\n");
            for (Object[] row : unbalanced) {
                sb.append("  - قيد: ").append(row[0]).append(" (مدين: ").append(row[1])
                  .append(", دائن: ").append(row[2]).append(")\n");
            }
            throw new IllegalStateException(sb.toString());
        }

        p.setClosed(true);
        p.setClosedAt(Instant.now());
        p.setClosedBy(userId);
        AccountingPeriod saved = periodRepository.save(p);

        log.info("Period {} ({} → {}) closed by user {}",
                p.getName(), p.getStartDate(), p.getEndDate(), userId);

        return saved;
    }

    public AccountingPeriod reopenPeriod(Long periodId, Long userId) {
        AccountingPeriod p = periodRepository.findById(periodId)
                .orElseThrow(() -> new IllegalArgumentException("Period not found: " + periodId));
        p.setClosed(false);
        p.setClosedAt(null);
        p.setClosedBy(null);
        log.info("Period {} reopened by user {}", p.getName(), userId);
        return periodRepository.save(p);
    }

    // ═══════════════════════════════════════════════════════════════
    //  CLOSE FISCAL YEAR — with actual closing entries
    // ═══════════════════════════════════════════════════════════════

    public FiscalYear closeFiscalYear(Long yearId, Long userId) {
        FiscalYear fy = fiscalYearRepository.findById(yearId)
                .orElseThrow(() -> new IllegalArgumentException("Fiscal year not found: " + yearId));

        if (Boolean.TRUE.equals(fy.getClosed())) {
            throw new IllegalStateException("السنة المالية مغلقة مسبقاً");
        }

        // ─── 1. Verify all periods are closed ───
        List<AccountingPeriod> periods = periodRepository.findByFiscalYearIdOrderByPeriodNumberAsc(yearId);
        List<AccountingPeriod> openPeriods = periods.stream()
                .filter(p -> !Boolean.TRUE.equals(p.getClosed()))
                .toList();
        if (!openPeriods.isEmpty()) {
            StringBuilder sb = new StringBuilder("لا يمكن إغلاق السنة: الفترات التالية ما زالت مفتوحة:\n");
            for (AccountingPeriod p : openPeriods) {
                sb.append("  - ").append(p.getName()).append("\n");
            }
            throw new IllegalStateException(sb.toString());
        }

        // ─── 2. Verify that every journal entry in the year is balanced ───
        List<Object[]> unbalanced = lineRepository.findUnbalancedEntriesInPeriod(
                fy.getStartDate(), fy.getEndDate());
        if (unbalanced != null && !unbalanced.isEmpty()) {
            throw new IllegalStateException(
                    "لا يمكن إغلاق السنة: توجد " + unbalanced.size() + " قيود غير متوازنة");
        }

        // ─── 3. Generate the closing entry (classes 6 & 7 → 120000/129000) ───
        LocalDate closingDate = fy.getEndDate();
        String resultAccount = getResultAccount(fy.getStartDate(), fy.getEndDate());

        List<AccountingDtos.CreateJournalEntryLineRequest> lines = new ArrayList<>();

        // Aggregate balances of classes 6 (charges) and 7 (revenues)
        List<Object[]> classBalances = lineRepository.aggregateTrialBalance(
                null, fy.getStartDate(), fy.getEndDate());

        BigDecimal totalDebitClosing = BigDecimal.ZERO;
        BigDecimal totalCreditClosing = BigDecimal.ZERO;

        for (Object[] row : classBalances) {
            String code = (String) row[0];
            BigDecimal deb = nz((BigDecimal) row[1]);
            BigDecimal crd = nz((BigDecimal) row[2]);

            if (code == null || code.isEmpty()) continue;
            char c0 = code.charAt(0);

            // Class 6 (charges) and 7 (revenues) — closing them to result account
            if (c0 == '6' || c0 == '7') {
                BigDecimal netDebit = deb.subtract(crd);

                if (netDebit.signum() == 0) continue;

                if (netDebit.signum() > 0) {
                    // Debit balance → reverse by crediting
                    lines.add(new AccountingDtos.CreateJournalEntryLineRequest(
                            code,
                            "إقفال حساب " + code + " للسنة المالية " + fy.getName(),
                            BigDecimal.ZERO,
                            netDebit.setScale(2, RoundingMode.HALF_UP),
                            null, null
                    ));
                    totalCreditClosing = totalCreditClosing.add(netDebit);
                } else {
                    // Credit balance → reverse by debiting
                    BigDecimal abs = netDebit.abs();
                    lines.add(new AccountingDtos.CreateJournalEntryLineRequest(
                            code,
                            "إقفال حساب " + code + " للسنة المالية " + fy.getName(),
                            abs.setScale(2, RoundingMode.HALF_UP),
                            BigDecimal.ZERO,
                            null, null
                    ));
                    totalDebitClosing = totalDebitClosing.add(abs);
                }
            }
        }

        if (lines.isEmpty()) {
            log.info("Fiscal year {} has no class 6/7 balances — closing without entry", fy.getName());
        } else {
            // Balance: result account gets the difference
            BigDecimal netResult = totalCreditClosing.subtract(totalDebitClosing);
            BigDecimal absResult = netResult.abs().setScale(2, RoundingMode.HALF_UP);

            if (netResult.signum() > 0) {
                // Profit → debit result account (class 1 credit)
                lines.add(new AccountingDtos.CreateJournalEntryLineRequest(
                        resultAccount,
                        "نتيجة السنة المالية " + fy.getName() + " (ربح)",
                        absResult, BigDecimal.ZERO, null, null
                ));
            } else if (netResult.signum() < 0) {
                // Loss → credit result account
                lines.add(new AccountingDtos.CreateJournalEntryLineRequest(
                        resultAccount,
                        "نتيجة السنة المالية " + fy.getName() + " (خسارة)",
                        BigDecimal.ZERO, absResult, null, null
                ));
            }

            AccountingDtos.CreateJournalEntryRequest req = new AccountingDtos.CreateJournalEntryRequest(
                    closingDate,
                    "CLOSING",
                    "CLOSE-" + fy.getId(),
                    "قيد إقفال السنة المالية " + fy.getName(),
                    null,
                    "CLOSE-FY-" + fy.getId(),
                    lines
            );

            try {
                JournalEntry entry = postingService.postEntry(req, userId);
                log.info("Fiscal year {} closing entry posted: {} (result: {})",
                        fy.getName(), entry.getEntryNumber(), netResult);
            } catch (Exception e) {
                log.error("Failed to post closing entry for fiscal year {}: {}",
                        fy.getName(), e.getMessage(), e);
                throw new IllegalStateException(
                        "فشل ترحيل قيد الإقفال: " + e.getMessage(), e);
            }
        }

        // ─── 4. Mark as closed ───
        fy.setClosed(true);
        fy.setClosedAt(Instant.now());
        fy.setClosedBy(userId);
        FiscalYear saved = fiscalYearRepository.save(fy);

        log.info("Fiscal year {} closed by user {}", fy.getName(), userId);
        return saved;
    }

    private String getResultAccount(LocalDate start, LocalDate end) {
        // Determine if the year resulted in profit or loss by comparing class 6 and 7
        List<Object[]> balances = lineRepository.aggregateTrialBalance(null, start, end);
        BigDecimal totalClass6 = BigDecimal.ZERO;
        BigDecimal totalClass7 = BigDecimal.ZERO;

        for (Object[] row : balances) {
            String code = (String) row[0];
            if (code == null || code.isEmpty()) continue;
            char c0 = code.charAt(0);
            BigDecimal deb = nz((BigDecimal) row[1]);
            BigDecimal crd = nz((BigDecimal) row[2]);

            if (c0 == '6') {
                totalClass6 = totalClass6.add(deb).subtract(crd);
            } else if (c0 == '7') {
                totalClass7 = totalClass7.add(crd).subtract(deb);
            }
        }

        BigDecimal netResult = totalClass7.subtract(totalClass6);
        // 120000 = Bénéfice, 129000 = Perte
        return netResult.signum() >= 0 ? "120000" : "129000";
    }

    private static BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }
}

