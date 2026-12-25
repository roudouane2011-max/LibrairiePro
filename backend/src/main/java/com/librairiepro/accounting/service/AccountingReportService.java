package com.librairiepro.accounting.service;

import com.librairiepro.accounting.domain.Account;
import com.librairiepro.accounting.domain.JournalEntryLine;
import com.librairiepro.accounting.dto.AccountingDtos;
import com.librairiepro.accounting.repository.AccountRepository;
import com.librairiepro.accounting.repository.JournalEntryLineRepository;
import com.librairiepro.customers.Customer;
import com.librairiepro.customers.CustomerRepository;
import com.librairiepro.suppliers.Supplier;
import com.librairiepro.suppliers.SupplierRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Service
@Transactional(readOnly = true)
public class AccountingReportService {

    private final AccountRepository accountRepository;
    private final JournalEntryLineRepository lineRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;

    public AccountingReportService(AccountRepository accountRepository,
                                  JournalEntryLineRepository lineRepository,
                                  CustomerRepository customerRepository,
                                  SupplierRepository supplierRepository) {
        this.accountRepository = accountRepository;
        this.lineRepository = lineRepository;
        this.customerRepository = customerRepository;
        this.supplierRepository = supplierRepository;
    }

    /**
     * Generates the Trial Balance (ميزان المراجعة بالمجاميع والأرصدة) with optional Commercial Register isolation.
     */
    public AccountingDtos.TrialBalanceDto getTrialBalance(Long commercialRegisterId, LocalDate fromDate, LocalDate toDate) {
        LocalDate effectiveFrom = fromDate != null ? fromDate : LocalDate.of(2000, 1, 1);
        LocalDate effectiveTo = toDate != null ? toDate : LocalDate.now();

        List<Account> allAccounts = accountRepository.findAll(Sort.by("accountCode").ascending());

        // 1. Opening aggregates (before fromDate)
        Map<String, BigDecimal[]> openingMap = new HashMap<>();
        for (Object[] row : lineRepository.aggregateOpeningBalances(commercialRegisterId, effectiveFrom)) {
            String code = (String) row[0];
            BigDecimal deb = (BigDecimal) row[1];
            BigDecimal crd = (BigDecimal) row[2];
            openingMap.put(code, new BigDecimal[]{nz(deb), nz(crd)});
        }

        // 2. Period aggregates (between fromDate and toDate)
        Map<String, BigDecimal[]> periodMap = new HashMap<>();
        for (Object[] row : lineRepository.aggregateTrialBalance(commercialRegisterId, effectiveFrom, effectiveTo)) {
            String code = (String) row[0];
            BigDecimal deb = (BigDecimal) row[1];
            BigDecimal crd = (BigDecimal) row[2];
            periodMap.put(code, new BigDecimal[]{nz(deb), nz(crd)});
        }

        List<AccountingDtos.TrialBalanceRow> rows = new ArrayList<>();

        BigDecimal sumOpeningDebit = BigDecimal.ZERO;
        BigDecimal sumOpeningCredit = BigDecimal.ZERO;
        BigDecimal sumPeriodDebit = BigDecimal.ZERO;
        BigDecimal sumPeriodCredit = BigDecimal.ZERO;
        BigDecimal sumEndingDebit = BigDecimal.ZERO;
        BigDecimal sumEndingCredit = BigDecimal.ZERO;

        for (Account a : allAccounts) {
            BigDecimal[] op = openingMap.getOrDefault(a.getAccountCode(), new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
            BigDecimal[] pr = periodMap.getOrDefault(a.getAccountCode(), new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});

            if (op[0].signum() == 0 && op[1].signum() == 0 && pr[0].signum() == 0 && pr[1].signum() == 0) {
                continue;
            }

            BigDecimal opNet = op[0].subtract(op[1]);
            BigDecimal opDeb = opNet.signum() > 0 ? opNet : BigDecimal.ZERO;
            BigDecimal opCrd = opNet.signum() < 0 ? opNet.abs() : BigDecimal.ZERO;

            BigDecimal prDeb = pr[0];
            BigDecimal prCrd = pr[1];

            BigDecimal endNet = opNet.add(prDeb).subtract(prCrd);
            BigDecimal endDeb = endNet.signum() > 0 ? endNet : BigDecimal.ZERO;
            BigDecimal endCrd = endNet.signum() < 0 ? endNet.abs() : BigDecimal.ZERO;

            rows.add(new AccountingDtos.TrialBalanceRow(
                    a.getAccountCode(),
                    a.getNameAr(),
                    a.getNameFr(),
                    a.getAccountClass(),
                    opDeb, opCrd,
                    prDeb, prCrd,
                    endDeb, endCrd
            ));

            sumOpeningDebit = sumOpeningDebit.add(opDeb);
            sumOpeningCredit = sumOpeningCredit.add(opCrd);
            sumPeriodDebit = sumPeriodDebit.add(prDeb);
            sumPeriodCredit = sumPeriodCredit.add(prCrd);
            sumEndingDebit = sumEndingDebit.add(endDeb);
            sumEndingCredit = sumEndingCredit.add(endCrd);
        }

        boolean balanced = sumEndingDebit.compareTo(sumEndingCredit) == 0;

        return new AccountingDtos.TrialBalanceDto(
                effectiveFrom, effectiveTo, rows,
                sumOpeningDebit, sumOpeningCredit,
                sumPeriodDebit, sumPeriodCredit,
                sumEndingDebit, sumEndingCredit,
                balanced
        );
    }

    public AccountingDtos.TrialBalanceDto getTrialBalance(LocalDate fromDate, LocalDate toDate) {
        return getTrialBalance(null, fromDate, toDate);
    }

    /**
     * Generates the General Ledger (دفتر الأستاذ العام) for a specific account.
     */
    public AccountingDtos.GeneralLedgerDto getGeneralLedger(String accountCode, Long commercialRegisterId, LocalDate fromDate, LocalDate toDate) {
        Account account = accountRepository.findByAccountCode(accountCode)
                .orElseThrow(() -> new IllegalArgumentException("Account not found: " + accountCode));

        LocalDate effectiveFrom = fromDate != null ? fromDate : LocalDate.of(2000, 1, 1);
        LocalDate effectiveTo = toDate != null ? toDate : LocalDate.now();

        // 1. Calculate opening balance before fromDate
        BigDecimal opening = BigDecimal.ZERO;
        for (Object[] row : lineRepository.aggregateOpeningBalances(commercialRegisterId, effectiveFrom)) {
            if (accountCode.equals(row[0])) {
                BigDecimal deb = nz((BigDecimal) row[1]);
                BigDecimal crd = nz((BigDecimal) row[2]);
                opening = deb.subtract(crd);
                break;
            }
        }

        // 2. Fetch lines
        List<JournalEntryLine> dbLines = lineRepository.findForGeneralLedger(accountCode, commercialRegisterId, effectiveFrom, effectiveTo);

        List<AccountingDtos.GeneralLedgerLine> lines = new ArrayList<>();
        BigDecimal running = opening;
        BigDecimal totalDeb = BigDecimal.ZERO;
        BigDecimal totalCrd = BigDecimal.ZERO;

        for (JournalEntryLine l : dbLines) {
            BigDecimal deb = nz(l.getDebitAmount());
            BigDecimal crd = nz(l.getCreditAmount());
            running = running.add(deb).subtract(crd);

            totalDeb = totalDeb.add(deb);
            totalCrd = totalCrd.add(crd);

            lines.add(new AccountingDtos.GeneralLedgerLine(
                    l.getJournalEntry().getEntryDate(),
                    l.getJournalEntry().getEntryNumber(),
                    l.getJournalEntry().getSourceDocument(),
                    l.getDescription() != null ? l.getDescription() : l.getJournalEntry().getDescription(),
                    deb, crd, running
            ));
        }

        return new AccountingDtos.GeneralLedgerDto(
                account.getAccountCode(),
                account.getNameAr(),
                account.getNameFr(),
                opening,
                lines,
                totalDeb,
                totalCrd,
                running
        );
    }

    public AccountingDtos.GeneralLedgerDto getGeneralLedger(String accountCode, LocalDate fromDate, LocalDate toDate) {
        return getGeneralLedger(accountCode, null, fromDate, toDate);
    }

    /**
     * Generates a Customer Statement of Account (كشف حساب زبون).
     */
    public AccountingDtos.TierStatementDto getCustomerStatement(Long customerId, LocalDate fromDate, LocalDate toDate) {
        Customer c = customerRepository.findById(customerId)
                .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + customerId));

        LocalDate effectiveFrom = fromDate != null ? fromDate : LocalDate.of(2000, 1, 1);
        LocalDate effectiveTo = toDate != null ? toDate : LocalDate.now();

        // ─── 1. Compute opening balance (all movements BEFORE effectiveFrom) ───
        BigDecimal opening = lineRepository.findCustomerOpeningBalance(customerId, effectiveFrom);
        if (opening == null) opening = BigDecimal.ZERO;
        opening = opening.setScale(2, java.math.RoundingMode.HALF_UP);

        // ─── 2. Fetch lines within the period ───
        List<JournalEntryLine> dbLines = lineRepository.findForCustomerStatement(customerId, effectiveFrom, effectiveTo);

        List<AccountingDtos.TierStatementLine> lines = new ArrayList<>();
        BigDecimal running = opening;
        BigDecimal totalDeb = BigDecimal.ZERO;
        BigDecimal totalCrd = BigDecimal.ZERO;

        // Opening row
        if (opening.signum() != 0) {
            lines.add(new AccountingDtos.TierStatementLine(
                    effectiveFrom,
                    "OPENING",
                    null,
                    "رصيد افتتاحي - Solde d\'ouverture",
                    opening.signum() > 0 ? opening : BigDecimal.ZERO,
                    opening.signum() < 0 ? opening.abs() : BigDecimal.ZERO,
                    running
            ));
        }

        for (JournalEntryLine l : dbLines) {
            BigDecimal deb = nz(l.getDebitAmount());
            BigDecimal crd = nz(l.getCreditAmount());
            running = running.add(deb).subtract(crd);

            totalDeb = totalDeb.add(deb);
            totalCrd = totalCrd.add(crd);

            lines.add(new AccountingDtos.TierStatementLine(
                    l.getJournalEntry().getEntryDate(),
                    l.getJournalEntry().getEntryNumber(),
                    l.getJournalEntry().getSourceDocument(),
                    l.getDescription() != null ? l.getDescription() : l.getJournalEntry().getDescription(),
                    deb, crd, running
            ));
        }

        return new AccountingDtos.TierStatementDto(
                c.getId(), c.getName(), "CUSTOMER",
                opening, lines, totalDeb, totalCrd, running
        );
    }

    /**
     * Generates a Supplier Statement of Account (كشف حساب مورد).
     */
    public AccountingDtos.TierStatementDto getSupplierStatement(Long supplierId, LocalDate fromDate, LocalDate toDate) {
        Supplier s = supplierRepository.findById(supplierId)
                .orElseThrow(() -> new IllegalArgumentException("Supplier not found: " + supplierId));

        LocalDate effectiveFrom = fromDate != null ? fromDate : LocalDate.of(2000, 1, 1);
        LocalDate effectiveTo = toDate != null ? toDate : LocalDate.now();

        // ─── 1. Compute opening balance (all movements BEFORE effectiveFrom) ───
        // For suppliers, normal balance is CREDIT (we owe them).
        BigDecimal opening = lineRepository.findSupplierOpeningBalance(supplierId, effectiveFrom);
        if (opening == null) opening = BigDecimal.ZERO;
        opening = opening.setScale(2, java.math.RoundingMode.HALF_UP);

        // ─── 2. Fetch lines within the period ───
        List<JournalEntryLine> dbLines = lineRepository.findForSupplierStatement(supplierId, effectiveFrom, effectiveTo);

        List<AccountingDtos.TierStatementLine> lines = new ArrayList<>();
        BigDecimal running = opening;
        BigDecimal totalDeb = BigDecimal.ZERO;
        BigDecimal totalCrd = BigDecimal.ZERO;

        if (opening.signum() != 0) {
            lines.add(new AccountingDtos.TierStatementLine(
                    effectiveFrom,
                    "OPENING",
                    null,
                    "رصيد افتتاحي - Solde d\'ouverture",
                    opening.signum() < 0 ? opening.abs() : BigDecimal.ZERO,
                    opening.signum() > 0 ? opening : BigDecimal.ZERO,
                    running
            ));
        }

        for (JournalEntryLine l : dbLines) {
            BigDecimal deb = nz(l.getDebitAmount());
            BigDecimal crd = nz(l.getCreditAmount());
            running = running.add(crd).subtract(deb);

            totalDeb = totalDeb.add(deb);
            totalCrd = totalCrd.add(crd);

            lines.add(new AccountingDtos.TierStatementLine(
                    l.getJournalEntry().getEntryDate(),
                    l.getJournalEntry().getEntryNumber(),
                    l.getJournalEntry().getSourceDocument(),
                    l.getDescription() != null ? l.getDescription() : l.getJournalEntry().getDescription(),
                    deb, crd, running
            ));
        }

        return new AccountingDtos.TierStatementDto(
                s.getId(), s.getName(), "SUPPLIER",
                opening, lines, totalDeb, totalCrd, running
        );
    }

    /**
     * Generates Income Statement (حساب النتائج TCR - Compte de Résultat).
     */
    public AccountingDtos.IncomeStatementDto getIncomeStatement(Long commercialRegisterId, LocalDate fromDate, LocalDate toDate) {
        LocalDate effectiveFrom = fromDate != null ? fromDate : LocalDate.of(2000, 1, 1);
        LocalDate effectiveTo = toDate != null ? toDate : LocalDate.now();

        BigDecimal revenue = BigDecimal.ZERO;
        BigDecimal cogs = BigDecimal.ZERO;
        BigDecimal operatingExpenses = BigDecimal.ZERO;

        for (Object[] row : lineRepository.aggregateTrialBalance(commercialRegisterId, effectiveFrom, effectiveTo)) {
            String code = (String) row[0];
            BigDecimal deb = nz((BigDecimal) row[1]);
            BigDecimal crd = nz((BigDecimal) row[2]);

            if (code.startsWith("7")) {
                revenue = revenue.add(crd.subtract(deb));
            } else if (code.startsWith("600")) {
                cogs = cogs.add(deb.subtract(crd));
            } else if (code.startsWith("6")) {
                operatingExpenses = operatingExpenses.add(deb.subtract(crd));
            }
        }

        BigDecimal grossMargin = revenue.subtract(cogs);
        BigDecimal operatingProfit = grossMargin.subtract(operatingExpenses);
        BigDecimal netProfit = operatingProfit;

        return new AccountingDtos.IncomeStatementDto(
                effectiveFrom, effectiveTo,
                revenue, cogs, grossMargin,
                operatingExpenses, operatingProfit, netProfit
        );
    }

    public AccountingDtos.IncomeStatementDto getIncomeStatement(LocalDate fromDate, LocalDate toDate) {
        return getIncomeStatement(null, fromDate, toDate);
    }

    /**
     * Generates Balance Sheet (الميزانية المحاسبية Bilan).
     */
    public AccountingDtos.BalanceSheetDto getBalanceSheet(Long commercialRegisterId, LocalDate asOfDate) {
        LocalDate date = asOfDate != null ? asOfDate : LocalDate.now();

        BigDecimal assets = BigDecimal.ZERO;
        BigDecimal liabilities = BigDecimal.ZERO;
        BigDecimal equity = BigDecimal.ZERO;

        for (Object[] row : lineRepository.aggregateOpeningBalances(commercialRegisterId, date.plusDays(1))) {
            String code = (String) row[0];
            BigDecimal deb = nz((BigDecimal) row[1]);
            BigDecimal crd = nz((BigDecimal) row[2]);
            BigDecimal netDebit = deb.subtract(crd);

            if (code.startsWith("2") || code.startsWith("3") || code.startsWith("5") || code.startsWith("411") || code.startsWith("4456")) {
                assets = assets.add(netDebit);
            } else if (code.startsWith("401") || code.startsWith("419") || code.startsWith("421") || code.startsWith("444") || code.startsWith("4457")) {
                liabilities = liabilities.add(netDebit.negate());
            } else if (code.startsWith("1")) {
                equity = equity.add(netDebit.negate());
            }
        }

        BigDecimal diff = assets.subtract(liabilities.add(equity));

        return new AccountingDtos.BalanceSheetDto(
                date, assets, liabilities, equity, diff
        );
    }

    public AccountingDtos.BalanceSheetDto getBalanceSheet(LocalDate asOfDate) {
        return getBalanceSheet(null, asOfDate);
    }

    private BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }
}

