package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.Account;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, Long> {

    Optional<Account> findByAccountCode(String accountCode);

    boolean existsByAccountCode(String accountCode);

    List<Account> findByAccountClass(Integer accountClass, Sort sort);

    List<Account> findByActiveTrue(Sort sort);

    @Query("SELECT a FROM Account a WHERE " +
           "LOWER(a.accountCode) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(a.nameAr) LIKE LOWER(CONCAT('%', :q, '%')) OR " +
           "LOWER(a.nameFr) LIKE LOWER(CONCAT('%', :q, '%'))")
    List<Account> search(@Param("q") String q, Sort sort);
}
