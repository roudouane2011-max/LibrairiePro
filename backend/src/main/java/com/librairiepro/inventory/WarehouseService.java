package com.librairiepro.inventory;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@Transactional
public class WarehouseService {

    private final WarehouseRepository repository;
    private final ProductWarehouseStockRepository stockRepository;

    public WarehouseService(WarehouseRepository repository,
                            ProductWarehouseStockRepository stockRepository) {
        this.repository = repository;
        this.stockRepository = stockRepository;
    }

    @Transactional(readOnly = true)
    public List<WarehouseDto.Response> list(Boolean activeOnly) {
        List<Warehouse> list = Boolean.TRUE.equals(activeOnly)
                ? repository.findAllByActiveTrueOrderByNameAsc()
                : repository.findAllByOrderByNameAsc();
        return list.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public WarehouseDto.Response get(Long id) {
        return toResponse(find(id));
    }

    @Transactional(readOnly = true)
    public WarehouseDto.Response getDefault() {
        return repository.findByIsDefaultTrue()
                .map(this::toResponse)
                .orElseGet(() -> {
                    Warehouse w = ensureDefaultWarehouse();
                    return toResponse(w);
                });
    }

    public WarehouseDto.Response create(WarehouseDto.Request req) {
        String name = req.name().trim();
        if (repository.existsByNameIgnoreCase(name)) {
            throw new IllegalArgumentException("اسم المستودع موجود بالفعل: " + name);
        }

        String code = req.code() == null || req.code().isBlank()
                ? generateCode(name)
                : req.code().trim().toUpperCase();

        if (repository.existsByCode(code)) {
            throw new IllegalArgumentException("رمز المستودع موجود بالفعل: " + code);
        }

        boolean isDef = Boolean.TRUE.equals(req.isDefault());
        if (isDef) {
            repository.findByIsDefaultTrue().ifPresent(oldDef -> {
                oldDef.setIsDefault(false);
                repository.save(oldDef);
            });
        } else if (repository.count() == 0) {
            isDef = true;
        }

        Warehouse w = Warehouse.builder()
                .name(name)
                .code(code)
                .address(req.address())
                .phone(req.phone())
                .isDefault(isDef)
                .active(req.active() == null ? true : req.active())
                .build();

        return toResponse(repository.save(w));
    }

    public WarehouseDto.Response update(Long id, WarehouseDto.Request req) {
        Warehouse w = find(id);
        String name = req.name().trim();
        if (!name.equalsIgnoreCase(w.getName()) && repository.existsByNameIgnoreCase(name)) {
            throw new IllegalArgumentException("اسم المستودع موجود بالفعل: " + name);
        }

        if (req.code() != null && !req.code().isBlank()) {
            String code = req.code().trim().toUpperCase();
            if (!code.equals(w.getCode()) && repository.existsByCode(code)) {
                throw new IllegalArgumentException("رمز المستودع موجود بالفعل: " + code);
            }
            w.setCode(code);
        }

        w.setName(name);
        w.setAddress(req.address());
        w.setPhone(req.phone());

        if (req.isDefault() != null && req.isDefault() && !Boolean.TRUE.equals(w.getIsDefault())) {
            repository.findByIsDefaultTrue().ifPresent(oldDef -> {
                oldDef.setIsDefault(false);
                repository.save(oldDef);
            });
            w.setIsDefault(true);
        }

        if (req.active() != null) {
            w.setActive(req.active());
        }

        return toResponse(repository.save(w));
    }

    public void delete(Long id) {
        Warehouse w = find(id);
        if (Boolean.TRUE.equals(w.getIsDefault())) {
            throw new IllegalStateException("لا يمكن حذف المستودع الافتراضي للمؤسسة");
        }

        if (stockRepository.existsByWarehouseIdAndQuantityGreaterThan(id, BigDecimal.ZERO)) {
            throw new IllegalStateException("لا يمكن حذف المستودع لوجود منتجات بمخزون فعلي بداخله");
        }

        stockRepository.deleteByWarehouseId(id);
        repository.delete(w);
    }

    public Warehouse ensureDefaultWarehouse() {
        return repository.findByIsDefaultTrue().orElseGet(() -> {
            Warehouse def = Warehouse.builder()
                    .name("المستودع الرئيسي")
                    .code("WH-MAIN")
                    .address("المقر الرئيسي للمؤسسة")
                    .isDefault(true)
                    .active(true)
                    .build();
            return repository.save(def);
        });
    }

    public Warehouse find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("المستودع غير موجود برقم: " + id));
    }

    private String generateCode(String name) {
        long count = repository.count() + 1;
        return "WH-" + String.format("%02d", count);
    }

    private WarehouseDto.Response toResponse(Warehouse w) {
        return new WarehouseDto.Response(
                w.getId(),
                w.getCode(),
                w.getName(),
                w.getAddress(),
                w.getPhone(),
                w.getIsDefault(),
                w.getActive(),
                w.getCreatedAt(),
                w.getUpdatedAt()
        );
    }
}
