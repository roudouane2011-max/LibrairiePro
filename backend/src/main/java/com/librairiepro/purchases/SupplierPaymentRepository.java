package com.librairiepro.purchases;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupplierPaymentRepository extends JpaRepository<SupplierPayment, Long> {
    List<SupplierPayment> findBySupplierIdOrderByPaidAtDesc(Long supplierId);
    List<SupplierPayment> findByPoId(Long poId);
    Page<SupplierPayment> findAllByOrderByPaidAtDesc(Pageable pageable);
    long countByCommercialRegisterId(Long commercialRegisterId);
    long countByCommercialRegisterIdIsNull();
    Page<SupplierPayment> findByCommercialRegisterIdIsNullOrderByPaidAtDesc(Pageable pageable);
}
