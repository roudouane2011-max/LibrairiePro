package com.librairiepro.suppliers;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@Transactional
public class SupplierService {

    private final SupplierRepository repository;
    public SupplierService(SupplierRepository repository) { this.repository = repository; }

    @Transactional(readOnly = true)
    public Page<SupplierDto.Response> search(String q, Boolean active, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("name").ascending());
        return repository.search((q == null || q.isBlank()) ? "" : q.trim(), active, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public SupplierDto.Response get(Long id) { return toResponse(find(id)); }

    public SupplierDto.Response create(SupplierDto.Request req) {
        String code = blankToNull(req.code());
        if (code != null && repository.existsByCode(code))
            throw new IllegalArgumentException("Supplier code already exists: " + code);
        Supplier s = Supplier.builder()
                .code(code).name(req.name()).nameAr(req.nameAr())
                .phone(req.phone()).email(req.email()).address(req.address()).city(req.city())
                .nif(req.nif()).rc(req.rc()).notes(req.notes())
                .currentDebt(BigDecimal.ZERO)
                .active(req.active() == null ? Boolean.TRUE : req.active())
                .build();
        return toResponse(repository.save(s));
    }

    public SupplierDto.Response update(Long id, SupplierDto.Request req) {
        Supplier s = find(id);
        String code = blankToNull(req.code());
        if (code != null && !code.equals(s.getCode()) && repository.existsByCode(code))
            throw new IllegalArgumentException("Supplier code already exists: " + code);
        s.setCode(code); s.setName(req.name()); s.setNameAr(req.nameAr());
        s.setPhone(req.phone()); s.setEmail(req.email()); s.setAddress(req.address()); s.setCity(req.city());
        s.setNif(req.nif()); s.setRc(req.rc()); s.setNotes(req.notes());
        if (req.active() != null) s.setActive(req.active());
        return toResponse(repository.save(s));
    }

    public void delete(Long id) { repository.delete(find(id)); }

    private Supplier find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Supplier not found: " + id));
    }
    private String blankToNull(String s) { return (s == null || s.isBlank()) ? null : s.trim(); }

    private SupplierDto.Response toResponse(Supplier s) {
        return new SupplierDto.Response(
                s.getId(), s.getCode(), s.getName(), s.getNameAr(),
                s.getPhone(), s.getEmail(), s.getAddress(), s.getCity(),
                s.getNif(), s.getRc(), s.getNotes(),
                s.getCurrentDebt(), s.getActive(), s.getCreatedAt(), s.getUpdatedAt()
        );
    }
}

