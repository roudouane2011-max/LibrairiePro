package com.librairiepro.licensing;

import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class LicenseController {

    private final LicenseService service;
    public LicenseController(LicenseService service) { this.service = service; }

    // Admin endpoints
    @GetMapping("/licenses")
    @PreAuthorize("hasRole('ADMIN')")
    public Page<LicenseDto.Response> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.search(q, status, page, size);
    }

    @PostMapping("/licenses")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<LicenseDto.Response> create(@Valid @RequestBody LicenseDto.CreateRequest req) {
        return ResponseEntity.ok(service.create(req));
    }

    @PostMapping("/licenses/{id}/revoke")
    @PreAuthorize("hasRole('ADMIN')")
    public LicenseDto.Response revoke(@PathVariable Long id) {
        return service.revoke(id);
    }

    @DeleteMapping("/licenses/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/licenses/{id}/devices")
    @PreAuthorize("hasRole('ADMIN')")
    public List<LicenseDto.DeviceResponse> devices(@PathVariable Long id) {
        return service.devices(id);
    }

    // Public activation endpoint (used by client apps)
    @PostMapping("/licensing/activate")
    public LicenseDto.ActivateResponse activate(@Valid @RequestBody LicenseDto.ActivateRequest req) {
        return service.activate(req);
    }
}
