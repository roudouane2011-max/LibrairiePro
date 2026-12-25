package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.Expense;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface ExpenseRepository extends JpaRepository<Expense, Long>, org.springframework.data.jpa.repository.JpaSpecificationExecutor<Expense> {

    Optional<Expense> findByExpenseNumber(String expenseNumber);

    default Page<Expense> search(String q,
                                 Long categoryId,
                                 LocalDate from,
                                 LocalDate to,
                                 Pageable pageable) {
        org.springframework.data.jpa.domain.Specification<Expense> spec = (root, query, cb) -> {
            java.util.List<jakarta.persistence.criteria.Predicate> predicates = new java.util.ArrayList<>();
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("expenseDate"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("expenseDate"), to));
            }
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(root.get("expenseNumber")), pattern),
                    cb.like(cb.lower(root.get("description")), pattern),
                    cb.like(cb.lower(root.get("beneficiary")), pattern)
                ));
            }
            return predicates.isEmpty() ? cb.conjunction() : cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return findAll(spec, pageable);
    }

    long countByCommercialRegisterId(Long commercialRegisterId);

    long countByCommercialRegisterIdIsNull();

    Page<Expense> findByCommercialRegisterIdIsNullOrderByExpenseDateDesc(Pageable pageable);
}
