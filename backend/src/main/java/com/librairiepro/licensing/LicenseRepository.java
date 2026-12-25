package com.librairiepro.licensing;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface LicenseRepository extends JpaRepository<License, Long> {
    Optional<License> findByLicenseKey(String licenseKey);

    @Query(value = """
        SELECT l FROM License l
        WHERE (:q = '' OR
               LOWER(l.licenseKey)    LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(l.customerName)  LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(l.companyName)   LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:status = '' OR l.status = :status)
        """,
        countQuery = """
        SELECT COUNT(l) FROM License l
        WHERE (:q = '' OR
               LOWER(l.licenseKey)    LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(l.customerName)  LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(l.companyName)   LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:status = '' OR l.status = :status)
        """)
    Page<License> search(@Param("q") String q, @Param("status") String status, Pageable pageable);
}
