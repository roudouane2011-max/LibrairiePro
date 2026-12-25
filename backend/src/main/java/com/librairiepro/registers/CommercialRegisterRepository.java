package com.librairiepro.registers;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CommercialRegisterRepository extends JpaRepository<CommercialRegister, Long> {

    List<CommercialRegister> findByActiveTrueOrderByCodeAsc();

    List<CommercialRegister> findAllByOrderByCodeAsc();

    Optional<CommercialRegister> findByCode(String code);

    Optional<CommercialRegister> findFirstByDefaultRegisterTrue();

    boolean existsByCode(String code);

    boolean existsByInvoicePrefix(String invoicePrefix);

    Optional<CommercialRegister> findByInvoicePrefix(String invoicePrefix);

    @Modifying
    @Query("UPDATE CommercialRegister r SET r.defaultRegister = false WHERE r.id <> :id")
    void clearOtherDefaults(@Param("id") Long id);
}
