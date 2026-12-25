package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.JournalEntryLine;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface JournalEntryLineRepository extends JpaRepository<JournalEntryLine, Long> {

    /**
     * Aggregates opening balances (before {@code beforeDate}) grouped by account code.
     * Returns rows of [accountCode, totalDebit, totalCredit].
     */
    @Query("""
        SELECT l.accountCode, COALESCE(SUM(l.debitAmount), 0), COALESCE(SUM(l.creditAmount), 0)
        FROM JournalEntryLine l
        JOIN l.journalEntry e
        WHERE (:registerId IS NULL OR e.commercialRegisterId = :registerId)
          AND e.entryDate < :beforeDate
        GROUP BY l.accountCode
    """)
    List<Object[]> aggregateOpeningBalances(
            @Param("registerId") Long registerId,
            @Param("beforeDate") LocalDate beforeDate);

    /**
     * Aggregates balances within a date range, grouped by account code.
     * Returns rows of [accountCode, totalDebit, totalCredit].
     */
    @Query("""
        SELECT l.accountCode, COALESCE(SUM(l.debitAmount), 0), COALESCE(SUM(l.creditAmount), 0)
        FROM JournalEntryLine l
        JOIN l.journalEntry e
        WHERE (:registerId IS NULL OR e.commercialRegisterId = :registerId)
          AND e.entryDate BETWEEN :fromDate AND :toDate
        GROUP BY l.accountCode
    """)
    List<Object[]> aggregateTrialBalance(
            @Param("registerId") Long registerId,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate);

    /** Fetches all lines for a specific account within a period (for the General Ledger). */
    @Query("""
        SELECT l FROM JournalEntryLine l
        JOIN FETCH l.journalEntry e
        WHERE l.accountCode = :accountCode
          AND (:registerId IS NULL OR e.commercialRegisterId = :registerId)
          AND e.entryDate BETWEEN :fromDate AND :toDate
        ORDER BY e.entryDate ASC, e.id ASC, l.lineNumber ASC
    """)
    List<JournalEntryLine> findForGeneralLedger(
            @Param("accountCode") String accountCode,
            @Param("registerId") Long registerId,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate);

    /** Fetches all lines for a specific customer within a period (for the Customer Statement). */
    @Query("""
        SELECT l FROM JournalEntryLine l
        JOIN FETCH l.journalEntry e
        WHERE l.customerId = :customerId
          AND e.entryDate BETWEEN :fromDate AND :toDate
        ORDER BY e.entryDate ASC, e.id ASC, l.lineNumber ASC
    """)
    List<JournalEntryLine> findForCustomerStatement(
            @Param("customerId") Long customerId,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate);

    /** Fetches all lines for a specific supplier within a period (for the Supplier Statement). */
    @Query("""
        SELECT l FROM JournalEntryLine l
        JOIN FETCH l.journalEntry e
        WHERE l.supplierId = :supplierId
          AND e.entryDate BETWEEN :fromDate AND :toDate
        ORDER BY e.entryDate ASC, e.id ASC, l.lineNumber ASC
    """)
    List<JournalEntryLine> findForSupplierStatement(
            @Param("supplierId") Long supplierId,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate);

    /** Fetches all lines of a journal entry, ordered by line number. */
    List<JournalEntryLine> findByJournalEntryIdOrderByLineNumberAsc(Long journalEntryId);

    /**
     * Net opening balance for a customer BEFORE the given date.
     * Positive = customer owes us. Negative = we owe customer.
     */
    @Query("""
        SELECT COALESCE(SUM(l.debitAmount - l.creditAmount), 0)
        FROM JournalEntryLine l
        JOIN l.journalEntry e
        WHERE l.customerId = :customerId
          AND e.entryDate < :beforeDate
    """)
    BigDecimal findCustomerOpeningBalance(
            @Param("customerId") Long customerId,
            @Param("beforeDate") LocalDate beforeDate);

    /**
     * Net opening balance for a supplier BEFORE the given date.
     * Positive = we owe supplier. Negative = supplier owes us.
     */
    @Query("""
        SELECT COALESCE(SUM(l.creditAmount - l.debitAmount), 0)
        FROM JournalEntryLine l
        JOIN l.journalEntry e
        WHERE l.supplierId = :supplierId
          AND e.entryDate < :beforeDate
    """)
    BigDecimal findSupplierOpeningBalance(
            @Param("supplierId") Long supplierId,
            @Param("beforeDate") LocalDate beforeDate);

    /**
     * Returns any journal entries in the given range where total debit ≠ total credit.
     * Used before closing a period or fiscal year.
     */
    @Query("""
        SELECT e.entryNumber, e.totalDebit, e.totalCredit
        FROM JournalEntry e
        WHERE e.entryDate BETWEEN :fromDate AND :toDate
          AND e.totalDebit <> e.totalCredit
    """)
    List<Object[]> findUnbalancedEntriesInPeriod(
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate);
}
