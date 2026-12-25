package com.librairiepro.returns;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PurchaseReturnRepository extends JpaRepository<PurchaseReturn, Long> {

    Page<PurchaseReturn> findAllByOrderByCreatedAtDesc(Pageable pageable);

    List<PurchaseReturn> findBySupplierIdOrderByCreatedAtDesc(Long supplierId);
}
