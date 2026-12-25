package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.CashTransaction;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CashTransactionRepository extends JpaRepository<CashTransaction, Long> {

    List<CashTransaction> findBySessionIdOrderByCreatedAtAsc(Long sessionId);

    Page<CashTransaction> findByCashAccountIdOrderByCreatedAtDesc(Long cashAccountId, Pageable pageable);

    Page<CashTransaction> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
