package com.librairiepro.inventory;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/warehouses")
public class WarehouseController {

    private final WarehouseService service;

    public WarehouseController(WarehouseService service) {
        this.service = service;
    }

    @GetMapping
    public List<WarehouseDto.Response> list(@RequestParam(required = false) Boolean activeOnly) {
        return service.list(activeOnly);
    }

    @GetMapping("/{id}")
    public WarehouseDto.Response get(@PathVariable Long id) {
        return service.get(id);
    }

    @GetMapping("/default")
    public WarehouseDto.Response getDefault() {
        return service.getDefault();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<WarehouseDto.Response> create(@Valid @RequestBody WarehouseDto.Request req) {
        return ResponseEntity.ok(service.create(req));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public WarehouseDto.Response update(@PathVariable Long id, @Valid @RequestBody WarehouseDto.Request req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
