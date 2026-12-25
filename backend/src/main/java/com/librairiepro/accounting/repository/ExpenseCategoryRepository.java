package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.ExpenseCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExpenseCategoryRepository extends JpaRepository<ExpenseCategory, Long> {
    Optional<ExpenseCategory> findByNameAr(String nameAr);
    List<ExpenseCategory> findByActiveTrue();
}
