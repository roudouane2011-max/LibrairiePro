package com.librairiepro.backup;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BackupHistoryRepository extends JpaRepository<BackupHistory, Long> {
    Page<BackupHistory> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
