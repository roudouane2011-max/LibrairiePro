package com.librairiepro.posservices;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PosServiceRepository extends JpaRepository<PosService, Long> {

    List<PosService> findAllByOrderBySortOrderAscNameAsc();

    List<PosService> findByActiveTrueOrderBySortOrderAscNameAsc();

    List<PosService> findByCategoryAndActiveTrueOrderBySortOrderAsc(String category);

    boolean existsByCode(String code);

    Optional<PosService> findByCode(String code);
}
