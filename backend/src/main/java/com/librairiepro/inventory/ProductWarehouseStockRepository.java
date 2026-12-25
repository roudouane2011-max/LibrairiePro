package com.librairiepro.inventory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ProductWarehouseStockRepository extends JpaRepository<ProductWarehouseStock, Long> {

    Optional<ProductWarehouseStock> findByProductIdAndWarehouseId(Long productId, Long warehouseId);

    List<ProductWarehouseStock> findByProductId(Long productId);

    List<ProductWarehouseStock> findByWarehouseId(Long warehouseId);

    @Query("SELECT COALESCE(SUM(s.quantity), 0) FROM ProductWarehouseStock s WHERE s.productId = :productId")
    BigDecimal sumQuantityByProductId(@Param("productId") Long productId);

    void deleteByProductId(Long productId);

    void deleteByWarehouseId(Long warehouseId);

    boolean existsByWarehouseIdAndQuantityGreaterThan(Long warehouseId, BigDecimal quantity);
}
