package com.librairiepro.purchases;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, Long> {

    @Query(value = """
        SELECT po FROM PurchaseOrder po
        WHERE (:q = '' OR
               LOWER(po.orderNumber) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:supplierId IS NULL OR po.supplierId = :supplierId)
          AND (:status = '' OR po.status = :status)
        ORDER BY po.createdAt DESC
        """,
        countQuery = """
        SELECT COUNT(po) FROM PurchaseOrder po
        WHERE (:q = '' OR
               LOWER(po.orderNumber) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:supplierId IS NULL OR po.supplierId = :supplierId)
          AND (:status = '' OR po.status = :status)
        """)
    Page<PurchaseOrder> search(@Param("q") String q,
                               @Param("supplierId") Long supplierId,
                               @Param("status") String status,
                               Pageable pageable);

    long countByCommercialRegisterId(Long commercialRegisterId);

    long countByCommercialRegisterIdIsNull();

    Page<PurchaseOrder> findByCommercialRegisterIdIsNullOrderByCreatedAtDesc(Pageable pageable);
}
