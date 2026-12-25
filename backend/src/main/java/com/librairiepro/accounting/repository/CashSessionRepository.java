package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.CashSession;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface CashSessionRepository extends JpaRepository<CashSession, Long> {

    Optional<CashSession> findFirstByUserIdAndStatusOrderByOpenedAtDesc(Long userId, String status);

    Optional<CashSession> findFirstByCashAccountIdAndStatusOrderByOpenedAtDesc(Long cashAccountId, String status);

    /** Pessimistic write lock on a session — used when closing it. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM CashSession s WHERE s.id = :id")
    Optional<CashSession> findByIdForUpdate(@Param("id") Long id);

    Page<CashSession> findAllByOrderByOpenedAtDesc(Pageable pageable);
}
