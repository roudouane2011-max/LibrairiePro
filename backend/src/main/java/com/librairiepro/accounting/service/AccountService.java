package com.librairiepro.accounting.service;

import com.librairiepro.accounting.domain.Account;
import com.librairiepro.accounting.dto.AccountingDtos;
import com.librairiepro.accounting.repository.AccountRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class AccountService {

    private final AccountRepository accountRepository;

    public AccountService(AccountRepository accountRepository) {
        this.accountRepository = accountRepository;
    }

    @Transactional(readOnly = true)
    public List<AccountingDtos.AccountDto> listAll(String q, Integer accountClass) {
        Sort sort = Sort.by("accountCode").ascending();
        List<Account> accounts;
        if (q != null && !q.isBlank()) {
            accounts = accountRepository.search(q.trim(), sort);
        } else if (accountClass != null) {
            accounts = accountRepository.findByAccountClass(accountClass, sort);
        } else {
            accounts = accountRepository.findAll(sort);
        }
        return accounts.stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public AccountingDtos.AccountDto getByCode(String code) {
        Account a = accountRepository.findByAccountCode(code)
                .orElseThrow(() -> new IllegalArgumentException("Account not found: " + code));
        return toDto(a);
    }

    public AccountingDtos.AccountDto create(AccountingDtos.CreateAccountRequest req) {
        if (req.accountCode() == null || req.accountCode().isBlank()) {
            throw new IllegalArgumentException("Account code cannot be empty");
        }
        if (accountRepository.existsByAccountCode(req.accountCode().trim())) {
            throw new IllegalArgumentException("Account code already exists: " + req.accountCode());
        }

        Account account = Account.builder()
                .accountCode(req.accountCode().trim())
                .nameAr(req.nameAr())
                .nameFr(req.nameFr() != null ? req.nameFr() : req.nameAr())
                .accountClass(req.accountClass() != null ? req.accountClass() : Character.getNumericValue(req.accountCode().charAt(0)))
                .parentCode(req.parentCode())
                .normalBalance(req.normalBalance() != null ? req.normalBalance() : "DEBIT")
                .allowReconciliation(Boolean.TRUE.equals(req.allowReconciliation()))
                .active(true)
                .build();

        return toDto(accountRepository.save(account));
    }

    private AccountingDtos.AccountDto toDto(Account a) {
        return new AccountingDtos.AccountDto(
                a.getId(), a.getAccountCode(), a.getNameAr(), a.getNameFr(),
                a.getAccountClass(), a.getParentCode(), a.getNormalBalance(),
                a.getAllowReconciliation(), a.getActive(), a.getCreatedAt()
        );
    }
}
