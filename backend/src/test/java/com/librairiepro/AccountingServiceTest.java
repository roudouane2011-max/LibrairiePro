package com.librairiepro;

import com.librairiepro.accounting.domain.JournalEntry;
import com.librairiepro.accounting.dto.AccountingDtos;
import com.librairiepro.accounting.service.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class AccountingServiceTest {

    @Autowired private PostingService postingService;
    @Autowired private AccountService accountService;
    @Autowired private CashService cashService;
    @Autowired private ExpenseService expenseService;
    @Autowired private AccountingReportService reportService;

    @Test
    void postEntry_balanced_shouldSucceed() {
        var req = new AccountingDtos.CreateJournalEntryRequest(
                LocalDate.now(),
                "MANUAL",
                "TEST-001",
                "Balanced test entry",
                List.of(
                        new AccountingDtos.CreateJournalEntryLineRequest("531100", "Cash in", new BigDecimal("1000.00"), BigDecimal.ZERO, null, null),
                        new AccountingDtos.CreateJournalEntryLineRequest("700100", "Book sales", BigDecimal.ZERO, new BigDecimal("1000.00"), null, null)
                )
        );

        JournalEntry entry = postingService.postEntry(req, 1L);
        assertThat(entry).isNotNull();
        assertThat(entry.getEntryNumber()).startsWith("JRN-");
        assertThat(entry.getTotalDebit()).isEqualByComparingTo("1000.00");
        assertThat(entry.getTotalCredit()).isEqualByComparingTo("1000.00");
        assertThat(entry.getStatus()).isEqualTo("POSTED");
    }

    @Test
    void postEntry_unbalanced_shouldFail() {
        var req = new AccountingDtos.CreateJournalEntryRequest(
                LocalDate.now(),
                "MANUAL",
                "TEST-002",
                "Unbalanced test entry",
                List.of(
                        new AccountingDtos.CreateJournalEntryLineRequest("531100", "Cash in", new BigDecimal("1000.00"), BigDecimal.ZERO, null, null),
                        new AccountingDtos.CreateJournalEntryLineRequest("700100", "Book sales", BigDecimal.ZERO, new BigDecimal("800.00"), null, null)
                )
        );

        assertThatThrownBy(() -> postingService.postEntry(req, 1L))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("unbalanced");
    }

    @Test
    void reverseEntry_shouldCreateInvertedEntry() {
        var req = new AccountingDtos.CreateJournalEntryRequest(
                LocalDate.now(),
                "MANUAL",
                "TEST-003",
                "Original entry",
                List.of(
                        new AccountingDtos.CreateJournalEntryLineRequest("531100", "Cash in", new BigDecimal("500.00"), BigDecimal.ZERO, null, null),
                        new AccountingDtos.CreateJournalEntryLineRequest("700200", "Sales", BigDecimal.ZERO, new BigDecimal("500.00"), null, null)
                )
        );

        JournalEntry original = postingService.postEntry(req, 1L);
        JournalEntry reversed = postingService.reverseEntry(original.getId(), "Correction test", 1L);

        assertThat(original.getStatus()).isEqualTo("REVERSED");
        assertThat(reversed.getStatus()).isEqualTo("POSTED");
        assertThat(reversed.getTotalDebit()).isEqualByComparingTo("500.00");
        assertThat(reversed.getTotalCredit()).isEqualByComparingTo("500.00");
    }

    @Test
    void trialBalance_shouldBeBalanced() {
        // Post an entry
        var req = new AccountingDtos.CreateJournalEntryRequest(
                LocalDate.now(),
                "MANUAL",
                "TEST-004",
                "Trial balance test",
                List.of(
                        new AccountingDtos.CreateJournalEntryLineRequest("531100", "Cash", new BigDecimal("2500.00"), BigDecimal.ZERO, null, null),
                        new AccountingDtos.CreateJournalEntryLineRequest("700100", "Sales", BigDecimal.ZERO, new BigDecimal("2500.00"), null, null)
                )
        );
        postingService.postEntry(req, 1L);

        var tb = reportService.getTrialBalance(null, null);
        assertThat(tb.isBalanced()).isTrue();
        assertThat(tb.totalEndingDebit()).isEqualByComparingTo(tb.totalEndingCredit());
    }

    @Test
    void cashSession_lifecycle_shouldWork() {
        var accounts = cashService.listAccounts();
        if (accounts.isEmpty()) return;
        Long accId = accounts.get(0).id();

        var openReq = new AccountingDtos.OpenSessionRequest(accId, new BigDecimal("5000.00"));
        var session = cashService.openSession(openReq, 1L);
        assertThat(session.status()).isEqualTo("OPEN");
        assertThat(session.openingBalance()).isEqualByComparingTo("5000.00");

        var closeReq = new AccountingDtos.CloseSessionRequest(new BigDecimal("5000.00"), "All good");
        var closed = cashService.closeSession(session.id(), closeReq);
        assertThat(closed.status()).isEqualTo("CLOSED");
        assertThat(closed.differenceAmount()).isEqualByComparingTo("0.00");
    }

    @Test
    void postEntry_emptyLines_shouldFail() {
        var req = new AccountingDtos.CreateJournalEntryRequest(
                LocalDate.now(), "MANUAL", "TEST-EMPTY", "Empty lines test", List.of()
        );
        assertThatThrownBy(() -> postingService.postEntry(req, 1L))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void postEntry_idempotency_shouldReturnSameEntryOnDuplicateSourceKey() {
        var lines = List.of(
                new AccountingDtos.CreateJournalEntryLineRequest("531100", "Cash", new BigDecimal("1200.00"), BigDecimal.ZERO, null, null),
                new AccountingDtos.CreateJournalEntryLineRequest("700100", "Sales", BigDecimal.ZERO, new BigDecimal("1200.00"), null, null)
        );

        var req = new AccountingDtos.CreateJournalEntryRequest(
                LocalDate.now(), "SALE", "INV-101", "Unique invoice test", 1L, "SALE-UNIQUE-101", lines
        );

        JournalEntry first = postingService.postEntry(req, 1L);
        assertThat(first).isNotNull();

        // Reposting with the exact same sourceKey returns the same entry without creating a duplicate
        JournalEntry second = postingService.postEntry(req, 1L);
        assertThat(second.getId()).isEqualTo(first.getId());
    }

    @Test
    void reverseEntry_cannotReverseTwice() {
        var req = new AccountingDtos.CreateJournalEntryRequest(
                LocalDate.now(),
                "MANUAL",
                "TEST-REV-TWICE",
                "Original entry to reverse",
                List.of(
                        new AccountingDtos.CreateJournalEntryLineRequest("531100", "Cash", new BigDecimal("350.00"), BigDecimal.ZERO, null, null),
                        new AccountingDtos.CreateJournalEntryLineRequest("700100", "Sales", BigDecimal.ZERO, new BigDecimal("350.00"), null, null)
                )
        );

        JournalEntry original = postingService.postEntry(req, 1L);
        postingService.reverseEntry(original.getId(), "First reversal", 1L);

        // Attempting to reverse the same entry a second time must fail
        assertThatThrownBy(() -> postingService.reverseEntry(original.getId(), "Second reversal attempt", 1L))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("معكوس بالفعل");
    }

    @Test
    void trialBalance_commercialRegisterIsolation() {
        // Entry for Commercial Register 1 (e.g. 1500 DZD)
        var linesCr1 = List.of(
                new AccountingDtos.CreateJournalEntryLineRequest("531100", "Cash CR1", new BigDecimal("1500.00"), BigDecimal.ZERO, null, null),
                new AccountingDtos.CreateJournalEntryLineRequest("700100", "Sales CR1", BigDecimal.ZERO, new BigDecimal("1500.00"), null, null)
        );
        var reqCr1 = new AccountingDtos.CreateJournalEntryRequest(
                LocalDate.now(), "SALE", "DOC-CR1", "CR1 Sale", 1L, "CR1-TX-001", linesCr1
        );
        postingService.postEntry(reqCr1, 1L);

        // Entry for Commercial Register 2 (e.g. 3000 DZD)
        var linesCr2 = List.of(
                new AccountingDtos.CreateJournalEntryLineRequest("531100", "Cash CR2", new BigDecimal("3000.00"), BigDecimal.ZERO, null, null),
                new AccountingDtos.CreateJournalEntryLineRequest("700100", "Sales CR2", BigDecimal.ZERO, new BigDecimal("3000.00"), null, null)
        );
        var reqCr2 = new AccountingDtos.CreateJournalEntryRequest(
                LocalDate.now(), "SALE", "DOC-CR2", "CR2 Sale", 2L, "CR2-TX-001", linesCr2
        );
        postingService.postEntry(reqCr2, 1L);

        // Trial balance isolated for CR 1
        var tbCr1 = reportService.getTrialBalance(1L, null, null);
        assertThat(tbCr1.isBalanced()).isTrue();
        assertThat(tbCr1.totalEndingDebit()).isEqualByComparingTo("1500.00");

        // Trial balance isolated for CR 2
        var tbCr2 = reportService.getTrialBalance(2L, null, null);
        assertThat(tbCr2.isBalanced()).isTrue();
        assertThat(tbCr2.totalEndingDebit()).isEqualByComparingTo("3000.00");

        // Consolidated trial balance (both CRs combined)
        var tbAll = reportService.getTrialBalance(null, null, null);
        assertThat(tbAll.isBalanced()).isTrue();
        assertThat(tbAll.totalEndingDebit()).isGreaterThanOrEqualTo(new BigDecimal("4500.00"));
    }

    @Autowired private com.librairiepro.accounting.repository.JournalEntryRepository entryRepository;
    @Autowired private com.librairiepro.accounting.repository.ExpenseRepository expenseRepository;

    @Test
    void searchEntries_withNullFilters_shouldSucceedWithoutDatabaseError() {
        // Create an entry
        var lines = List.of(
                new AccountingDtos.CreateJournalEntryLineRequest("531100", "Cash", new BigDecimal("500.00"), BigDecimal.ZERO, null, null),
                new AccountingDtos.CreateJournalEntryLineRequest("700100", "Sales", BigDecimal.ZERO, new BigDecimal("500.00"), null, null)
        );
        postingService.postEntry(new AccountingDtos.CreateJournalEntryRequest(
                LocalDate.now(), "MANUAL", "TEST-SEARCH-1", "Search entry test", lines
        ), 1L);

        // Search with ALL null/empty parameters (reproduces the exact user scenario)
        var page = entryRepository.search("", null, null, null, null, org.springframework.data.domain.PageRequest.of(0, 20));
        assertThat(page).isNotNull();
        assertThat(page.getContent()).isNotEmpty();

        // Search with date range filter
        var pageDate = entryRepository.search("", null, null, LocalDate.now().minusDays(1), LocalDate.now().plusDays(1), org.springframework.data.domain.PageRequest.of(0, 20));
        assertThat(pageDate).isNotNull();
        assertThat(pageDate.getContent()).isNotEmpty();

        // Search with keyword
        var pageKw = entryRepository.search("TEST-SEARCH-1", null, null, null, null, org.springframework.data.domain.PageRequest.of(0, 20));
        assertThat(pageKw).isNotNull();
        assertThat(pageKw.getContent()).hasSize(1);
    }

    @Test
    void searchExpenses_withNullFilters_shouldSucceedWithoutDatabaseError() {
        var page = expenseRepository.search("", null, null, null, org.springframework.data.domain.PageRequest.of(0, 20));
        assertThat(page).isNotNull();
    }

    @Test
    void reports_allFilterCombinations_shouldSucceed() {
        LocalDate today = LocalDate.now();

        // 1. Without any filter (reproduces user scenario: null, null, null)
        var tbNone = reportService.getTrialBalance(null, null, null);
        assertThat(tbNone).isNotNull();

        var isNone = reportService.getIncomeStatement(null, null, null);
        assertThat(isNone).isNotNull();

        var bsNone = reportService.getBalanceSheet(null, null);
        assertThat(bsNone).isNotNull();

        // 2. Commercial register only
        var tbCrOnly = reportService.getTrialBalance(1L, null, null);
        assertThat(tbCrOnly).isNotNull();

        var isCrOnly = reportService.getIncomeStatement(1L, null, null);
        assertThat(isCrOnly).isNotNull();

        var bsCrOnly = reportService.getBalanceSheet(1L, null);
        assertThat(bsCrOnly).isNotNull();

        // 3. Start date only
        var tbStartOnly = reportService.getTrialBalance(null, today.minusDays(7), null);
        assertThat(tbStartOnly).isNotNull();

        var isStartOnly = reportService.getIncomeStatement(null, today.minusDays(7), null);
        assertThat(isStartOnly).isNotNull();

        // 4. End date only
        var tbEndOnly = reportService.getTrialBalance(null, null, today);
        assertThat(tbEndOnly).isNotNull();

        var isEndOnly = reportService.getIncomeStatement(null, null, today);
        assertThat(isEndOnly).isNotNull();

        var bsDateOnly = reportService.getBalanceSheet(null, today);
        assertThat(bsDateOnly).isNotNull();

        // 5. All filters combined
        var tbAll = reportService.getTrialBalance(1L, today.minusDays(7), today);
        assertThat(tbAll).isNotNull();

        var isAll = reportService.getIncomeStatement(1L, today.minusDays(7), today);
        assertThat(isAll).isNotNull();

        var bsAll = reportService.getBalanceSheet(1L, today);
        assertThat(bsAll).isNotNull();
    }
}

