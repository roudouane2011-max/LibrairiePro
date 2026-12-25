package com.librairiepro.suppliers;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface SupplierRepository extends JpaRepository<Supplier, Long> {
    Optional<Supplier> findByCode(String code);
    boolean existsByCode(String code);

    @Query(value = """
        SELECT s FROM Supplier s
        WHERE (:q = '' OR
               LOWER(s.name)   LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(s.nameAr) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(s.phone)  LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(s.code)   LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:active IS NULL OR s.active = :active)
        """,
        countQuery = """
        SELECT COUNT(s) FROM Supplier s
        WHERE (:q = '' OR
               LOWER(s.name)   LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(s.nameAr) LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(s.phone)  LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(s.code)   LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:active IS NULL OR s.active = :active)
        """)
    Page<Supplier> search(@Param("q") String q, @Param("active") Boolean active, Pageable pageable);
}
