package com.librairiepro.accounting.service;

import com.librairiepro.accounting.domain.*;
import com.librairiepro.accounting.dto.AccountingDtos;
import com.librairiepro.accounting.repository.CashAccountRepository;
import com.librairiepro.accounting.repository.ExpenseCategoryRepository;
import com.librairiepro.accounting.repository.ExpenseRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@Transactional
public class ExpenseService {

    private static final DateTimeFormatter NUM_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final ExpenseRepository expenseRepository;
    private final ExpenseCategoryRepository categoryRepository;
    private final CashAccountRepository cashAccountRepository;
    private final PostingService postingService;

    public ExpenseService(ExpenseRepository expenseRepository,
                          ExpenseCategoryRepository categoryRepository,
                          CashAccountRepository cashAccountRepository,
                          PostingService postingService) {
        this.expenseRepository = expenseRepository;
        this.categoryRepository = categoryRepository;
        this.cashAccountRepository = cashAccountRepository;
        this.postingService = postingService;
    }

    @Transactional(readOnly = true)
    public List<AccountingDtos.ExpenseCategoryDto> listCategories() {
        return categoryRepository.findByActiveTrue().stream().map(this::toCategoryDto).toList();
    }

    public AccountingDtos.ExpenseCategoryDto createCategory(AccountingDtos.ExpenseCategoryDto req) {
        ExpenseCategory cat = ExpenseCategory.builder()
                .nameAr(req.nameAr())
                .nameFr(req.nameFr())
                .accountCode(req.accountCode() != null ? req.accountCode() : "615000")
                .active(true)
                .build();
        return toCategoryDto(categoryRepository.save(cat));
    }

    public AccountingDtos.ExpenseDto recordExpense(AccountingDtos.CreateExpenseRequest req, Long userId) {
        ExpenseCategory cat = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new IllegalArgumentException("Expense category not found: " + req.categoryId()));

        BigDecimal amount = req.amount() == null ? BigDecimal.ZERO : req.amount();
        if (amount.signum() <= 0) {
            throw new IllegalArgumentException("Expense amount must be positive");
        }

        LocalDate date = req.expenseDate() == null ? LocalDate.now() : req.expenseDate();

        // Credit account (Cash or Bank)
        String creditAccountCode = "531000";
        if (req.cashAccountId() != null) {
            CashAccount ca = cashAccountRepository.findById(req.cashAccountId()).orElse(null);
            if (ca != null) {
                creditAccountCode = ca.getAccountCode();
                ca.setCurrentBalance(ca.getCurrentBalance().subtract(amount));
                cashAccountRepository.save(ca);
            }
        }

        String expNum = "EXP-" + date.format(NUM_FMT)
                + "-" + String.format("%04d", (int)(Math.random() * 10000));

        // Create Journal Entry
        List<AccountingDtos.CreateJournalEntryLineRequest> jeLines = List.of(
                new AccountingDtos.CreateJournalEntryLineRequest(
                        cat.getAccountCode(),
                        "مصروف: " + req.description() + (req.beneficiary() != null ? " (" + req.beneficiary() + ")" : ""),
                        amount,
                        BigDecimal.ZERO,
                        null,
                        null
                ),
                new AccountingDtos.CreateJournalEntryLineRequest(
                        creditAccountCode,
                        "صرف نقدي/بنكي لمصروف " + expNum,
                        BigDecimal.ZERO,
                        amount,
                        null,
                        null
                )
        );

        AccountingDtos.CreateJournalEntryRequest jeReq = new AccountingDtos.CreateJournalEntryRequest(
                date,
                "EXPENSE",
                expNum,
                "مصروف " + cat.getNameAr() + " - " + req.description(),
                req.commercialRegisterId(),
                "EXP-" + expNum,
                jeLines
        );

        JournalEntry je = postingService.postEntry(jeReq, userId);

        Expense expense = Expense.builder()
                .expenseNumber(expNum)
                .expenseDate(date)
                .category(cat)
                .amount(amount)
                .paymentMethod(req.paymentMethod() == null ? "CASH" : req.paymentMethod())
                .cashAccountId(req.cashAccountId())
                .beneficiary(req.beneficiary())
                .description(req.description())
                .receiptReference(req.receiptReference())
                .commercialRegisterId(req.commercialRegisterId())
                .createdBy(userId)
                .journalEntryId(je.getId())
                .build();

        return toExpenseDto(expenseRepository.save(expense));
    }

    @Transactional(readOnly = true)
    public Page<AccountingDtos.ExpenseDto> search(String q, Long categoryId, LocalDate from, LocalDate to, int page, int size) {
        return expenseRepository.search(
                (q == null || q.isBlank()) ? "" : q.trim(),
                categoryId,
                from,
                to,
                PageRequest.of(page, size)
        ).map(this::toExpenseDto);
    }

    @Transactional(readOnly = true)
    public AccountingDtos.ExpenseDto getById(Long id) {
        return expenseRepository.findById(id)
                .map(this::toExpenseDto)
                .orElseThrow(() -> new IllegalArgumentException("Expense not found: " + id));
    }

    private AccountingDtos.ExpenseCategoryDto toCategoryDto(ExpenseCategory c) {
        return new AccountingDtos.ExpenseCategoryDto(c.getId(), c.getNameAr(), c.getNameFr(), c.getAccountCode(), c.getActive());
    }

    private AccountingDtos.ExpenseDto toExpenseDto(Expense e) {
        String cashName = null;
        if (e.getCashAccountId() != null) {
            cashName = cashAccountRepository.findById(e.getCashAccountId()).map(CashAccount::getName).orElse(null);
        }
        return new AccountingDtos.ExpenseDto(
                e.getId(), e.getExpenseNumber(), e.getExpenseDate(),
                e.getCategory().getId(), e.getCategory().getNameAr(),
                e.getAmount(), e.getPaymentMethod(),
                e.getCashAccountId(), cashName,
                e.getBeneficiary(), e.getDescription(), e.getReceiptReference(),
                e.getJournalEntryId(), e.getCreatedAt(), e.getCommercialRegisterId()
        );
    }
}
