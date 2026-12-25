package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.FiscalYear;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface FiscalYearRepository extends JpaRepository<FiscalYear, Long> {

    Optional<FiscalYear> findByName(String name);

    @Query("SELECT fy FROM FiscalYear fy WHERE :date BETWEEN fy.startDate AND fy.endDate")
    Optional<FiscalYear> findByDate(@Param("date") LocalDate date);
}
