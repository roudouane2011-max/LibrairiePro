package com.librairiepro.invoices;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface InvoiceTemplateRepository extends JpaRepository<InvoiceTemplate, Long> {

    List<InvoiceTemplate> findAllByOrderByCreatedAtDesc();

    List<InvoiceTemplate> findByActiveTrueOrderByCreatedAtDesc();

    Optional<InvoiceTemplate> findByCode(String code);

    Optional<InvoiceTemplate> findFirstByDefaultTemplateTrueAndActiveTrue();

    Optional<InvoiceTemplate> findFirstByCommercialRegisterIdAndActiveTrue(Long commercialRegisterId);

    Optional<InvoiceTemplate> findFirstByDocTypeAndActiveTrue(String docType);

    boolean existsByCode(String code);

    @Modifying
    @Query("UPDATE InvoiceTemplate t SET t.defaultTemplate = false WHERE t.id != :id")
    void clearOtherDefaults(@Param("id") Long id);
}
