package com.librairiepro.brands;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class BrandService {

    private final BrandRepository repository;

    public BrandService(BrandRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<BrandDto.Response> listAll() {
        return repository.findAll().stream()
                .sorted((a, b) -> a.getName().compareToIgnoreCase(b.getName()))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BrandDto.Response> listActive() {
        return repository.findByActiveTrueOrderByNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public BrandDto.Response get(Long id) {
        return toResponse(find(id));
    }

    public BrandDto.Response create(BrandDto.Request req) {
        String code = blankToNull(req.code());
        if (code != null && repository.existsByCode(code)) {
            throw new IllegalArgumentException("Brand code already exists: " + code);
        }

        Brand b = Brand.builder()
                .name(req.name())
                .nameAr(req.nameAr())
                .code(code)
                .description(req.description())
                .country(req.country())
                .active(req.active() == null ? Boolean.TRUE : req.active())
                .build();

        return toResponse(repository.save(b));
    }

    public BrandDto.Response update(Long id, BrandDto.Request req) {
        Brand b = find(id);
        String code = blankToNull(req.code());

        if (code != null && !code.equals(b.getCode()) && repository.existsByCode(code)) {
            throw new IllegalArgumentException("Brand code already exists: " + code);
        }

        b.setName(req.name());
        b.setNameAr(req.nameAr());
        b.setCode(code);
        b.setDescription(req.description());
        b.setCountry(req.country());
        if (req.active() != null) b.setActive(req.active());

        return toResponse(repository.save(b));
    }

    public void delete(Long id) {
        repository.delete(find(id));
    }

    private Brand find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Brand not found: " + id));
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private BrandDto.Response toResponse(Brand b) {
        return new BrandDto.Response(
                b.getId(), b.getName(), b.getNameAr(), b.getCode(),
                b.getDescription(), b.getCountry(), b.getActive(),
                b.getCreatedAt(), b.getUpdatedAt()
        );
    }
}
