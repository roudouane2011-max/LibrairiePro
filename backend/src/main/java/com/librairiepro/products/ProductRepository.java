package com.librairiepro.products;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    Optional<Product> findBySku(String sku);
    Optional<Product> findByBarcode(String barcode);
    boolean existsBySku(String sku);
    boolean existsByBarcode(String barcode);

    /**
     * Returns SKUs matching a prefix (e.g. "BOOKS-"). Used by SkuGeneratorService
     * to find the smallest free number without loading every product.
     */
    @Query("SELECT p.sku FROM Product p WHERE p.sku LIKE CONCAT(:prefix, '%')")
    java.util.List<String> findSkusByPrefix(@Param("prefix") String prefix);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);

    @Query(value = """
            SELECT p FROM Product p
            LEFT JOIN FETCH p.category
            LEFT JOIN FETCH p.brand
            LEFT JOIN FETCH p.unit
            LEFT JOIN FETCH p.warehouse
            WHERE (:q = '' OR
                   LOWER(p.name)     LIKE LOWER(CONCAT('%', :q, '%')) OR
                   LOWER(p.nameAr)   LIKE LOWER(CONCAT('%', :q, '%')) OR
                   LOWER(p.sku)      LIKE LOWER(CONCAT('%', :q, '%')) OR
                   LOWER(p.barcode)  LIKE LOWER(CONCAT('%', :q, '%')) OR
                   LOWER(p.isbn)     LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:categoryId  IS NULL OR p.category.id  = :categoryId)
              AND (:brandId     IS NULL OR p.brand.id     = :brandId)
              AND (:warehouseId IS NULL OR p.warehouse.id = :warehouseId)
              AND (:active      IS NULL OR p.active       = :active)
            """,
            countQuery = """
            SELECT COUNT(p) FROM Product p
            WHERE (:q = '' OR
                   LOWER(p.name)     LIKE LOWER(CONCAT('%', :q, '%')) OR
                   LOWER(p.nameAr)   LIKE LOWER(CONCAT('%', :q, '%')) OR
                   LOWER(p.sku)      LIKE LOWER(CONCAT('%', :q, '%')) OR
                   LOWER(p.barcode)  LIKE LOWER(CONCAT('%', :q, '%')) OR
                   LOWER(p.isbn)     LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:categoryId  IS NULL OR p.category.id  = :categoryId)
              AND (:brandId     IS NULL OR p.brand.id     = :brandId)
              AND (:warehouseId IS NULL OR p.warehouse.id = :warehouseId)
              AND (:active      IS NULL OR p.active       = :active)
            """)
    Page<Product> search(@Param("q") String q,
                         @Param("categoryId") Long categoryId,
                         @Param("brandId") Long brandId,
                         @Param("warehouseId") Long warehouseId,
                         @Param("active") Boolean active,
                         Pageable pageable);
}

