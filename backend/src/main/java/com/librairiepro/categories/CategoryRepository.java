package com.librairiepro.categories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    Optional<Category> findByCode(String code);

    boolean existsByCode(String code);

    List<Category> findByActiveTrueOrderBySortOrderAscNameAsc();

    List<Category> findByParentIsNullOrderBySortOrderAscNameAsc();

    @Query("SELECT c FROM Category c WHERE c.parent.id = :parentId ORDER BY c.sortOrder, c.name")
    List<Category> findByParentId(Long parentId);

    long countByParentId(Long parentId);
}
