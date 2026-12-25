package com.librairiepro.units;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UnitRepository extends JpaRepository<Unit, Long> {
    Optional<Unit> findByCode(String code);
    boolean existsByCode(String code);
    List<Unit> findByActiveTrueOrderBySortOrderAscNameAsc();
    List<Unit> findByTypeOrderBySortOrderAscNameAsc(UnitType type);
}
