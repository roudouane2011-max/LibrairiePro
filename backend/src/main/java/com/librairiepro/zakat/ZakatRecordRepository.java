package com.librairiepro.zakat;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ZakatRecordRepository extends JpaRepository<ZakatRecord, Long> {
    Page<ZakatRecord> findAllByOrderByCalculationDateDesc(Pageable pageable);
}
