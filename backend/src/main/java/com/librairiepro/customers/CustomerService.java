package com.librairiepro.customers;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@Transactional
public class CustomerService {

    private final CustomerRepository repository;

    public CustomerService(CustomerRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public Page<CustomerDto.Response> search(String q, Boolean active, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("name").ascending());
        return repository.search(
                (q == null || q.isBlank()) ? "" : q.trim(),
                active, pageable
        ).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public CustomerDto.Response get(Long id) { return toResponse(find(id)); }

    public CustomerDto.Response create(CustomerDto.Request req) {
        String code = blankToNull(req.code());
        if (code != null && repository.existsByCode(code)) {
            throw new IllegalArgumentException("Customer code already exists: " + code);
        }
        Customer c = Customer.builder()
                .code(code)
                .name(req.name())
                .nameAr(req.nameAr())
                .phone(req.phone())
                .email(req.email())
                .address(req.address())
                .city(req.city())
                .nif(req.nif())
                .rc(req.rc())
                .notes(req.notes())
                .creditLimit(nz(req.creditLimit()))
                .currentDebt(BigDecimal.ZERO)
                .customerType(req.customerType() == null ? "RETAIL" : req.customerType())
                .active(req.active() == null ? Boolean.TRUE : req.active())
                .build();
        return toResponse(repository.save(c));
    }

    public CustomerDto.Response update(Long id, CustomerDto.Request req) {
        Customer c = find(id);
        String code = blankToNull(req.code());
        if (code != null && !code.equals(c.getCode()) && repository.existsByCode(code)) {
            throw new IllegalArgumentException("Customer code already exists: " + code);
        }
        c.setCode(code);
        c.setName(req.name());
        c.setNameAr(req.nameAr());
        c.setPhone(req.phone());
        c.setEmail(req.email());
        c.setAddress(req.address());
        c.setCity(req.city());
        c.setNif(req.nif());
        c.setRc(req.rc());
        c.setNotes(req.notes());
        if (req.creditLimit() != null) c.setCreditLimit(req.creditLimit());
        if (req.customerType() != null) c.setCustomerType(req.customerType());
        if (req.active() != null) c.setActive(req.active());
        return toResponse(repository.save(c));
    }

    public void delete(Long id) { repository.delete(find(id)); }

    private Customer find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Customer not found: " + id));
    }
    private String blankToNull(String s) { return (s == null || s.isBlank()) ? null : s.trim(); }
    private BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }

    private CustomerDto.Response toResponse(Customer c) {
        return new CustomerDto.Response(
                c.getId(), c.getCode(), c.getName(), c.getNameAr(),
                c.getPhone(), c.getEmail(), c.getAddress(), c.getCity(),
                c.getNif(), c.getRc(), c.getNotes(),
                c.getCreditLimit(), c.getCurrentDebt(),
                c.getCustomerType(), c.getActive(),
                c.getCreatedAt(), c.getUpdatedAt()
        );
    }
}

