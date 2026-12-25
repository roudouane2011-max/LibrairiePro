package com.librairiepro.inventory;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface WarehouseRepository extends JpaRepository<Warehouse, Long> {

    Optional<Warehouse> findByNameIgnoreCase(String name);

    Optional<Warehouse> findByCode(String code);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByCode(String code);

    List<Warehouse> findAllByActiveTrueOrderByNameAsc();

    List<Warehouse> findAllByOrderByNameAsc();

    Optional<Warehouse> findByIsDefaultTrue();
}
