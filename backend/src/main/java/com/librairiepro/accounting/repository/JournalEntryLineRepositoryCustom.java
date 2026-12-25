package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.JournalEntryLine;

import java.time.LocalDate;
import java.util.List;

public interface JournalEntryLineRepositoryCustom {

    List<Object[]> aggregateTrialBalance(Long commercialRegisterId, LocalDate from, LocalDate to);

    List<Object[]> aggregateOpeningBalances(Long commercialRegisterId, LocalDate beforeDate);

    List<JournalEntryLine> findForGeneralLedger(String accountCode, Long commercialRegisterId, LocalDate from, LocalDate to);

    List<JournalEntryLine> findForCustomerStatement(Long customerId, Long commercialRegisterId, LocalDate from, LocalDate to);

    List<JournalEntryLine> findForSupplierStatement(Long supplierId, Long commercialRegisterId, LocalDate from, LocalDate to);
}
