package com.librairiepro.customers;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    Optional<Customer> findByCode(String code);
    boolean existsByCode(String code);

    /**
     * Pessimistic write lock on a customer row.
     * Used when updating currentDebt to prevent lost updates under concurrent sales.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Customer c WHERE c.id = :id")
    Optional<Customer> findByIdForUpdate(@Param("id") Long id);

    @Query(value = """
        SELECT c FROM Customer c
        WHERE (:q = '' OR
               LOWER(c.name)   LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(c.nameAr) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(c.phone)  LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(c.code)   LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:active IS NULL OR c.active = :active)
        """,
        countQuery = """
        SELECT COUNT(c) FROM Customer c
        WHERE (:q = '' OR
               LOWER(c.name)   LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(c.nameAr) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(c.phone)  LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(c.code)   LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:active IS NULL OR c.active = :active)
        """)
    Page<Customer> search(@Param("q") String q, @Param("active") Boolean active, Pageable pageable);
}
