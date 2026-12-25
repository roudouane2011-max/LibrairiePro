package com.librairiepro.menu;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserMenuPreferenceRepository extends JpaRepository<UserMenuPreference, UserMenuPreferenceId> {
    List<UserMenuPreference> findByUserIdOrderBySortOrderAsc(Long userId);
    void deleteByUserId(Long userId);
}
