package com.librairiepro.posservices;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/pos-services")
public class PosServiceController {

    private final PosServiceRepository repository;

    public PosServiceController(PosServiceRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<PosServiceDto.Response> list(
            @RequestParam(required = false, defaultValue = "false") boolean onlyActive) {
        List<PosService> list = onlyActive
                ? repository.findByActiveTrueOrderBySortOrderAscNameAsc()
                : repository.findAllByOrderBySortOrderAscNameAsc();
        return list.stream().map(this::toResponse).toList();
    }

    @GetMapping("/{id}")
    public PosServiceDto.Response get(@PathVariable Long id) {
        PosService s = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Service introuvable: " + id));
        return toResponse(s);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<PosServiceDto.Response> create(@Valid @RequestBody PosServiceDto.Request req) {
        String code = req.code();
        if (code == null || code.trim().isEmpty()) {
            code = "SRV_" + System.currentTimeMillis() % 1000000;
        } else {
            code = code.trim().toUpperCase().replaceAll("\\s+", "_");
        }

        if (repository.existsByCode(code)) {
            code = code + "_" + UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        }

        PosService entity = PosService.builder()
                .code(code)
                .name(req.name().trim())
                .nameFr(req.nameFr() != null ? req.nameFr().trim() : null)
                .category(req.category() != null ? req.category().trim().toUpperCase() : "OTHER")
                .price(req.price() != null ? req.price() : BigDecimal.ZERO)
                .costPrice(req.costPrice() != null ? req.costPrice() : BigDecimal.ZERO)
                .unitName(req.unitName() != null && !req.unitName().trim().isEmpty() ? req.unitName().trim() : "صفحة")
                .icon(req.icon() != null && !req.icon().trim().isEmpty() ? req.icon().trim() : "📄")
                .color(req.color() != null && !req.color().trim().isEmpty() ? req.color().trim() : "#2563eb")
                .sortOrder(req.sortOrder() != null ? req.sortOrder() : 0)
                .active(req.active() != null ? req.active() : true)
                .build();

        PosService saved = repository.save(entity);
        return ResponseEntity.ok(toResponse(saved));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public PosServiceDto.Response update(@PathVariable Long id, @Valid @RequestBody PosServiceDto.Request req) {
        PosService s = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Service introuvable: " + id));

        s.setName(req.name().trim());
        if (req.nameFr() != null) s.setNameFr(req.nameFr().trim());
        if (req.category() != null) s.setCategory(req.category().trim().toUpperCase());
        if (req.price() != null) s.setPrice(req.price());
        if (req.costPrice() != null) s.setCostPrice(req.costPrice());
        if (req.unitName() != null) s.setUnitName(req.unitName().trim());
        if (req.icon() != null) s.setIcon(req.icon().trim());
        if (req.color() != null) s.setColor(req.color().trim());
        if (req.sortOrder() != null) s.setSortOrder(req.sortOrder());
        if (req.active() != null) s.setActive(req.active());

        PosService saved = repository.save(s);
        return toResponse(saved);
    }

    @PutMapping("/quick-prices")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Transactional
    public ResponseEntity<List<PosServiceDto.Response>> updateQuickPrices(@Valid @RequestBody PosServiceDto.QuickPriceBatchRequest req) {
        if (req.items() != null) {
            for (PosServiceDto.QuickPriceItem it : req.items()) {
                repository.findById(it.id()).ifPresent(s -> {
                    if (it.price() != null) s.setPrice(it.price());
                    if (it.costPrice() != null) s.setCostPrice(it.costPrice());
                    if (it.active() != null) s.setActive(it.active());
                    repository.save(s);
                });
            }
        }
        List<PosService> all = repository.findAllByOrderBySortOrderAscNameAsc();
        return ResponseEntity.ok(all.stream().map(this::toResponse).toList());
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (repository.existsById(id)) {
            repository.deleteById(id);
        }
        return ResponseEntity.noContent().build();
    }

    private PosServiceDto.Response toResponse(PosService s) {
        return new PosServiceDto.Response(
                s.getId(),
                s.getCode(),
                s.getName(),
                s.getNameFr(),
                s.getCategory(),
                s.getPrice(),
                s.getCostPrice(),
                s.getUnitName(),
                s.getIcon(),
                s.getColor(),
                s.getSortOrder(),
                s.getActive()
        );
    }
}
