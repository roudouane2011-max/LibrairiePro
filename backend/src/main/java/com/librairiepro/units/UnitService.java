package com.librairiepro.units;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class UnitService {

    private final UnitRepository repository;

    public UnitService(UnitRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<UnitDto.Response> listAll() {
        return repository.findAll().stream()
                .sorted((a, b) -> {
                    int so = Integer.compare(
                            a.getSortOrder() == null ? 0 : a.getSortOrder(),
                            b.getSortOrder() == null ? 0 : b.getSortOrder());
                    return so != 0 ? so : a.getName().compareToIgnoreCase(b.getName());
                })
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UnitDto.Response> listActive() {
        return repository.findByActiveTrueOrderBySortOrderAscNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public UnitDto.Response get(Long id) {
        return toResponse(find(id));
    }

    public UnitDto.Response create(UnitDto.Request req) {
        if (repository.existsByCode(req.code())) {
            throw new IllegalArgumentException("Unit code already exists: " + req.code());
        }

        Unit u = Unit.builder()
                .name(req.name())
                .nameAr(req.nameAr())
                .code(req.code().trim().toUpperCase())
                .symbol(req.symbol())
                .type(req.type())
                .allowDecimals(req.allowDecimals() == null ? Boolean.FALSE : req.allowDecimals())
                .sortOrder(req.sortOrder() == null ? 0 : req.sortOrder())
                .active(req.active() == null ? Boolean.TRUE : req.active())
                .build();

        return toResponse(repository.save(u));
    }

    public UnitDto.Response update(Long id, UnitDto.Request req) {
        Unit u = find(id);

        String newCode = req.code().trim().toUpperCase();
        if (!newCode.equals(u.getCode()) && repository.existsByCode(newCode)) {
            throw new IllegalArgumentException("Unit code already exists: " + newCode);
        }

        u.setName(req.name());
        u.setNameAr(req.nameAr());
        u.setCode(newCode);
        u.setSymbol(req.symbol());
        u.setType(req.type());
        if (req.allowDecimals() != null) u.setAllowDecimals(req.allowDecimals());
        if (req.sortOrder() != null) u.setSortOrder(req.sortOrder());
        if (req.active() != null) u.setActive(req.active());

        return toResponse(repository.save(u));
    }

    public void delete(Long id) {
        repository.delete(find(id));
    }

    private Unit find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Unit not found: " + id));
    }

    private UnitDto.Response toResponse(Unit u) {
        return new UnitDto.Response(
                u.getId(), u.getName(), u.getNameAr(), u.getCode(), u.getSymbol(),
                u.getType(), u.getAllowDecimals(), u.getSortOrder(),
                u.getActive(), u.getCreatedAt(), u.getUpdatedAt()
        );
    }
}
