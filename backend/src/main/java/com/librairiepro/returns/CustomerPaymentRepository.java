package com.librairiepro.returns;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CustomerPaymentRepository extends JpaRepository<CustomerPayment, Long> {
    List<CustomerPayment> findByCustomerIdOrderByPaidAtDesc(Long customerId);
    Page<CustomerPayment> findAllByOrderByPaidAtDesc(Pageable pageable);
    long countByCommercialRegisterId(Long commercialRegisterId);
    long countByCommercialRegisterIdIsNull();
    Page<CustomerPayment> findByCommercialRegisterIdIsNullOrderByPaidAtDesc(Pageable pageable);
}
