package com.librairiepro.returns;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SaleReturnItemRepository extends JpaRepository<SaleReturnItem, Long> {
    List<SaleReturnItem> findBySaleReturnId(Long saleReturnId);
}
