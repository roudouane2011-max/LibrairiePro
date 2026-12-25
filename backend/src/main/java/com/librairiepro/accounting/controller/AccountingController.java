package com.librairiepro.accounting.controller;

import com.librairiepro.accounting.domain.AccountingPeriod;
import com.librairiepro.accounting.domain.FiscalYear;
import com.librairiepro.accounting.domain.JournalEntry;
import com.librairiepro.accounting.dto.AccountingDtos;
import com.librairiepro.accounting.repository.JournalEntryLineRepository;
import com.librairiepro.accounting.repository.JournalEntryRepository;
import com.librairiepro.accounting.service.*;
import com.librairiepro.auth.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/accounting")
public class AccountingController {

    private final AccountService accountService;
    private final PostingService postingService;
    private final CashService cashService;
    private final ExpenseService expenseService;
    private final FiscalYearService fiscalYearService;
    private final AccountingReportService reportService;
    private final JournalEntryRepository entryRepository;
    private final JournalEntryLineRepository lineRepository;

    public AccountingController(AccountService accountService,
                                PostingService postingService,
                                CashService cashService,
                                ExpenseService expenseService,
                                FiscalYearService fiscalYearService,
                                AccountingReportService reportService,
                                JournalEntryRepository entryRepository,
                                JournalEntryLineRepository lineRepository) {
        this.accountService = accountService;
        this.postingService = postingService;
        this.cashService = cashService;
        this.expenseService = expenseService;
        this.fiscalYearService = fiscalYearService;
        this.reportService = reportService;
        this.entryRepository = entryRepository;
        this.lineRepository = lineRepository;
    }

    private Long getUserId(UserPrincipal principal) {
        return (principal != null && principal.getUser() != null) ? principal.getUser().getId() : null;
    }

    // === Accounts ===

    @GetMapping("/accounts")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'REPORTS_FINANCIAL_VIEW', 'VIEW_REPORTS')")
    public List<AccountingDtos.AccountDto> listAccounts(@RequestParam(required = false) String q,
                                                       @RequestParam(required = false) Integer accountClass) {
        return accountService.listAll(q, accountClass);
    }

    @PostMapping("/accounts")
    @PreAuthorize("hasRole('ADMIN')")
    public AccountingDtos.AccountDto createAccount(@Valid @RequestBody AccountingDtos.CreateAccountRequest req) {
        return accountService.create(req);
    }

    // === Journal Entries ===

    @GetMapping("/entries")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'REPORTS_FINANCIAL_VIEW', 'VIEW_REPORTS')")
    public Page<AccountingDtos.JournalEntryDto> listEntries(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Long commercialRegisterId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return entryRepository.search(q, type, commercialRegisterId, from, to, PageRequest.of(page, size, org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "entryDate", "id"))).map(this::toEntryDto);
    }

    @PostMapping("/entries")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public AccountingDtos.JournalEntryDto createEntry(
            @Valid @RequestBody AccountingDtos.CreateJournalEntryRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        JournalEntry entry = postingService.postEntry(req, getUserId(principal));
        return toEntryDto(entry);
    }

    @PostMapping("/entries/{id}/reverse")
    @PreAuthorize("hasRole('ADMIN')")
    public AccountingDtos.JournalEntryDto reverseEntry(
            @PathVariable Long id,
            @RequestParam(required = false) String reason,
            @AuthenticationPrincipal UserPrincipal principal) {
        JournalEntry reversed = postingService.reverseEntry(id, reason, getUserId(principal));
        return toEntryDto(reversed);
    }

    // === Cash Accounts & Sessions ===

    @GetMapping("/cash/accounts")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'REGISTERS_MANAGE', 'PAYMENTS_MANAGE')")
    public List<AccountingDtos.CashAccountDto> listCashAccounts() {
        return cashService.listAccounts();
    }

    @GetMapping("/cash/current-session")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'REGISTERS_MANAGE', 'PAYMENTS_MANAGE')")
    public AccountingDtos.CashSessionDto getCurrentSession(@AuthenticationPrincipal UserPrincipal principal) {
        return cashService.getCurrentSession(getUserId(principal));
    }

    @PostMapping("/cash/open-session")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'REGISTERS_MANAGE', 'PAYMENTS_MANAGE')")
    public AccountingDtos.CashSessionDto openSession(
            @Valid @RequestBody AccountingDtos.OpenSessionRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return cashService.openSession(req, getUserId(principal));
    }

    @PostMapping("/cash/sessions/{id}/close")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'REGISTERS_MANAGE', 'PAYMENTS_MANAGE')")
    public AccountingDtos.CashSessionDto closeSession(
            @PathVariable Long id,
            @Valid @RequestBody AccountingDtos.CloseSessionRequest req) {
        return cashService.closeSession(id, req);
    }

    @GetMapping("/cash/sessions")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'REGISTERS_MANAGE', 'PAYMENTS_MANAGE')")
    public Page<AccountingDtos.CashSessionDto> listSessions(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return cashService.listSessions(page, size);
    }

    @PostMapping("/cash/transactions")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'REGISTERS_MANAGE', 'PAYMENTS_MANAGE')")
    public AccountingDtos.CashTxDto recordCashTx(
            @Valid @RequestBody AccountingDtos.CreateCashTxRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return cashService.recordTransaction(req, getUserId(principal));
    }

    @GetMapping("/cash/transactions")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'REGISTERS_MANAGE', 'PAYMENTS_MANAGE')")
    public Page<AccountingDtos.CashTxDto> listCashTransactions(
            @RequestParam(required = false) Long cashAccountId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return cashService.listTransactions(cashAccountId, page, size);
    }

    // === Operating Expenses ===

    @GetMapping("/expenses/categories")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'PAYMENTS_MANAGE')")
    public List<AccountingDtos.ExpenseCategoryDto> listExpenseCategories() {
        return expenseService.listCategories();
    }

    @PostMapping("/expenses/categories")
    @PreAuthorize("hasRole('ADMIN')")
    public AccountingDtos.ExpenseCategoryDto createExpenseCategory(@Valid @RequestBody AccountingDtos.ExpenseCategoryDto req) {
        return expenseService.createCategory(req);
    }

    @GetMapping("/expenses")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'PAYMENTS_MANAGE')")
    public Page<AccountingDtos.ExpenseDto> listExpenses(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return expenseService.search(q, categoryId, from, to, page, size);
    }

    @PostMapping("/expenses")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'PAYMENTS_MANAGE')")
    public AccountingDtos.ExpenseDto recordExpense(
            @Valid @RequestBody AccountingDtos.CreateExpenseRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        return expenseService.recordExpense(req, getUserId(principal));
    }

    @GetMapping("/expenses/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'PAYMENTS_MANAGE')")
    public AccountingDtos.ExpenseDto getExpense(@PathVariable Long id) {
        return expenseService.getById(id);
    }

    // === Fiscal Years & Periods ===

    @GetMapping("/fiscal-years")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'REPORTS_FINANCIAL_VIEW', 'VIEW_REPORTS')")
    public List<FiscalYear> listFiscalYears() {
        return fiscalYearService.listYears();
    }

    @GetMapping("/fiscal-years/{id}/periods")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'REPORTS_FINANCIAL_VIEW', 'VIEW_REPORTS')")
    public List<AccountingPeriod> listPeriods(@PathVariable Long id) {
        return fiscalYearService.listPeriods(id);
    }

    @PostMapping("/periods/{id}/close")
    @PreAuthorize("hasRole('ADMIN')")
    public AccountingPeriod closePeriod(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return fiscalYearService.closePeriod(id, getUserId(principal));
    }

    @PostMapping("/periods/{id}/reopen")
    @PreAuthorize("hasRole('ADMIN')")
    public AccountingPeriod reopenPeriod(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        return fiscalYearService.reopenPeriod(id, getUserId(principal));
    }

    // === Reports ===

    @GetMapping("/reports/trial-balance")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'REPORTS_FINANCIAL_VIEW', 'VIEW_REPORTS')")
    public AccountingDtos.TrialBalanceDto getTrialBalance(
            @RequestParam(required = false) Long commercialRegisterId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return reportService.getTrialBalance(commercialRegisterId, from, to);
    }

    @GetMapping("/reports/general-ledger")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'REPORTS_FINANCIAL_VIEW', 'VIEW_REPORTS')")
    public AccountingDtos.GeneralLedgerDto getGeneralLedger(
            @RequestParam String accountCode,
            @RequestParam(required = false) Long commercialRegisterId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return reportService.getGeneralLedger(accountCode, commercialRegisterId, from, to);
    }

    @GetMapping("/reports/customer-statement/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'REPORTS_FINANCIAL_VIEW', 'VIEW_REPORTS', 'CUSTOMERS_VIEW', 'ACCOUNTS_BALANCES_VIEW')")
    public AccountingDtos.TierStatementDto getCustomerStatement(
            @PathVariable Long id,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return reportService.getCustomerStatement(id, from, to);
    }

    @GetMapping("/reports/supplier-statement/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'ROLE_MANAGER', 'REPORTS_FINANCIAL_VIEW', 'VIEW_REPORTS', 'SUPPLIERS_MANAGE', 'ACCOUNTS_BALANCES_VIEW')")
    public AccountingDtos.TierStatementDto getSupplierStatement(
            @PathVariable Long id,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return reportService.getSupplierStatement(id, from, to);
    }

    @GetMapping("/reports/income-statement")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'REPORTS_FINANCIAL_VIEW', 'VIEW_REPORTS')")
    public AccountingDtos.IncomeStatementDto getIncomeStatement(
            @RequestParam(required = false) Long commercialRegisterId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return reportService.getIncomeStatement(commercialRegisterId, from, to);
    }

    @GetMapping("/reports/balance-sheet")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_ACCOUNTANT', 'REPORTS_FINANCIAL_VIEW', 'VIEW_REPORTS')")
    public AccountingDtos.BalanceSheetDto getBalanceSheet(
            @RequestParam(required = false) Long commercialRegisterId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate asOf) {
        return reportService.getBalanceSheet(commercialRegisterId, asOf);
    }

    private AccountingDtos.JournalEntryDto toEntryDto(JournalEntry je) {
        var lines = lineRepository.findByJournalEntryIdOrderByLineNumberAsc(je.getId()).stream()
                .map(l -> new AccountingDtos.JournalEntryLineDto(
                        l.getId(), l.getAccountCode(), null, l.getLineNumber(),
                        l.getDescription(), l.getDebitAmount(), l.getCreditAmount(),
                        l.getCustomerId(), null, l.getSupplierId(), null
                )).toList();

        return new AccountingDtos.JournalEntryDto(
                je.getId(), je.getEntryNumber(), je.getEntryDate(),
                je.getFiscalYearId(), je.getPeriodId(), je.getEntryType(),
                je.getSourceDocument(), je.getDescription(),
                je.getTotalDebit(), je.getTotalCredit(), je.getStatus(),
                je.getCommercialRegisterId(), je.getSourceKey(),
                je.getReversed(), je.getReversedByEntryId(), je.getReversalReason(), je.getReversedAt(),
                je.getCreatedBy(), je.getPostedAt(), je.getReversedEntryId(), lines
        );
    }
}
