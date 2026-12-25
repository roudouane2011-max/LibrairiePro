package com.librairiepro.brands;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BrandRepository extends JpaRepository<Brand, Long> {
    Optional<Brand> findByCode(String code);
    boolean existsByCode(String code);
    List<Brand> findByActiveTrueOrderByNameAsc();
}
