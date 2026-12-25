package com.librairiepro.returns;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SaleReturnRepository extends JpaRepository<SaleReturn, Long> {

    Page<SaleReturn> findAllByOrderByCreatedAtDesc(Pageable pageable);

    /** Returns all returns for a specific sale (used to compute already-returned quantities). */
    List<SaleReturn> findBySaleId(Long saleId);
}
