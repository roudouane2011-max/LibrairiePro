package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.AccountingPeriod;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AccountingPeriodRepository extends JpaRepository<AccountingPeriod, Long> {

    List<AccountingPeriod> findByFiscalYearIdOrderByPeriodNumberAsc(Long fiscalYearId);

    @Query("SELECT ap FROM AccountingPeriod ap WHERE :date BETWEEN ap.startDate AND ap.endDate")
    Optional<AccountingPeriod> findByDate(@Param("date") LocalDate date);
}
