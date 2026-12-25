package com.librairiepro.sales;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface SaleRepository extends JpaRepository<Sale, Long> {

    @Query(value = """
        SELECT s FROM Sale s
        WHERE (:q = '' OR
               LOWER(s.saleNumber) LIKE LOWER(CONCAT('%', :q, '%')) OR
               (s.customerSnapshot IS NOT NULL AND LOWER(s.customerSnapshot) LIKE LOWER(CONCAT('%', :q, '%'))))
          AND (:customerId IS NULL OR s.customerId = :customerId)
          AND (:registerId IS NULL OR s.commercialRegisterId = :registerId)
          AND (:channel IS NULL OR
               (:channel = 'POS' AND s.customerId IS NULL) OR
               (:channel = 'CUSTOMER' AND s.customerId IS NOT NULL))
          AND (:docType IS NULL OR s.docType = :docType)
          AND (:paymentMethod IS NULL OR s.paymentMethod = :paymentMethod)
          AND (:isCanceled IS NULL OR s.isCanceled = :isCanceled)
          AND s.createdAt >= :from
          AND s.createdAt <= :to
        """,
        countQuery = """
        SELECT COUNT(s) FROM Sale s
        WHERE (:q = '' OR
               LOWER(s.saleNumber) LIKE LOWER(CONCAT('%', :q, '%')) OR
               (s.customerSnapshot IS NOT NULL AND LOWER(s.customerSnapshot) LIKE LOWER(CONCAT('%', :q, '%'))))
          AND (:customerId IS NULL OR s.customerId = :customerId)
          AND (:registerId IS NULL OR s.commercialRegisterId = :registerId)
          AND (:channel IS NULL OR
               (:channel = 'POS' AND s.customerId IS NULL) OR
               (:channel = 'CUSTOMER' AND s.customerId IS NOT NULL))
          AND (:docType IS NULL OR s.docType = :docType)
          AND (:paymentMethod IS NULL OR s.paymentMethod = :paymentMethod)
          AND (:isCanceled IS NULL OR s.isCanceled = :isCanceled)
          AND s.createdAt >= :from
          AND s.createdAt <= :to
        """)
    Page<Sale> searchAdvanced(@Param("q") String q,
                              @Param("customerId") Long customerId,
                              @Param("registerId") Long registerId,
                              @Param("channel") String channel,
                              @Param("docType") String docType,
                              @Param("paymentMethod") String paymentMethod,
                              @Param("isCanceled") Boolean isCanceled,
                              @Param("from") Instant from,
                              @Param("to") Instant to,
                              Pageable pageable);

    @Query("""
        SELECT
            COUNT(s),
            COALESCE(SUM(CASE WHEN s.isCanceled = false AND s.docType <> 'PF' THEN s.total ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN s.isCanceled = false AND s.docType <> 'PF' THEN s.discountAmount ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN s.isCanceled = false AND s.docType <> 'PF' THEN s.paidAmount ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN s.isCanceled = false AND s.docType <> 'PF' AND s.total > s.paidAmount THEN (s.total - s.paidAmount) ELSE 0 END), 0),
            COALESCE(SUM(CASE WHEN s.isCanceled = true THEN 1 ELSE 0 END), 0)
        FROM Sale s
        WHERE (:channel IS NULL OR
               (:channel = 'POS' AND s.customerId IS NULL) OR
               (:channel = 'CUSTOMER' AND s.customerId IS NOT NULL))
          AND (:registerId IS NULL OR s.commercialRegisterId = :registerId)
          AND (:docType IS NULL OR s.docType = :docType)
          AND (:paymentMethod IS NULL OR s.paymentMethod = :paymentMethod)
          AND (:isCanceled IS NULL OR s.isCanceled = :isCanceled)
          AND s.createdAt >= :from
          AND s.createdAt <= :to
    """)
    java.util.List<Object[]> getSalesSummary(
            @Param("channel") String channel,
            @Param("registerId") Long registerId,
            @Param("docType") String docType,
            @Param("paymentMethod") String paymentMethod,
            @Param("isCanceled") Boolean isCanceled,
            @Param("from") Instant from,
            @Param("to") Instant to);

    default Page<Sale> search(String q, Long customerId, Long registerId, Instant from, Instant to, Pageable pageable) {
        return searchAdvanced(q, customerId, registerId, null, null, null, null, from, to, pageable);
    }

    java.util.List<Sale> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    long countByCommercialRegisterId(Long commercialRegisterId);

    long countByCommercialRegisterIdIsNull();

    Page<Sale> findByCommercialRegisterIdIsNullOrderByCreatedAtDesc(Pageable pageable);
}
