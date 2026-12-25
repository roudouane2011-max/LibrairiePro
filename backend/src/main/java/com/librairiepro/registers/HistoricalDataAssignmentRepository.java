package com.librairiepro.registers;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HistoricalDataAssignmentRepository extends JpaRepository<HistoricalDataAssignment, Long> {

    Page<HistoricalDataAssignment> findAllByOrderByAssignedAtDesc(Pageable pageable);

    long countByNewRegisterId(Long registerId);
}
