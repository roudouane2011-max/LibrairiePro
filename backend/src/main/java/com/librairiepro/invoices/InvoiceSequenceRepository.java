package com.librairiepro.invoices;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InvoiceSequenceRepository extends JpaRepository<InvoiceSequence, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM InvoiceSequence s WHERE s.commercialRegisterId = :regId AND s.docType = :docType AND s.year = :year")
    Optional<InvoiceSequence> findWithLock(
            @Param("regId") Long regId,
            @Param("docType") String docType,
            @Param("year") Integer year
    );

    Optional<InvoiceSequence> findByCommercialRegisterIdAndDocTypeAndYear(Long commercialRegisterId, String docType, Integer year);
}
