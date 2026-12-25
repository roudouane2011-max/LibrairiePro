package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.AccountingSetting;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AccountingSettingRepository extends JpaRepository<AccountingSetting, Long> {
    Optional<AccountingSetting> findBySettingKey(String settingKey);
}
