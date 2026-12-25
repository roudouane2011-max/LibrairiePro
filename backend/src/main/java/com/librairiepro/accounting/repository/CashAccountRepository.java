package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.CashAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CashAccountRepository extends JpaRepository<CashAccount, Long> {
    Optional<CashAccount> findByName(String name);
    List<CashAccount> findByActiveTrue();
    Optional<CashAccount> findByAccountCode(String accountCode);
}
