package com.librairiepro.settings;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/settings")
public class SystemSettingsController {

    private final SystemSettingsService service;

    public SystemSettingsController(SystemSettingsService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'MANAGE_SETTINGS', 'SETTINGS_MANAGE')")
    public Map<String, String> getAll() {
        return service.getAll();
    }

    @GetMapping("/category/{category}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'MANAGE_SETTINGS', 'SETTINGS_MANAGE')")
    public Map<String, String> getByCategory(@PathVariable String category) {
        return service.getByCategory(category);
    }

    @GetMapping("/receipt")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'MANAGE_SETTINGS', 'SETTINGS_MANAGE', 'PRINT_SETTINGS_MANAGE', 'SALES_PRINT', 'SALES_POS_VIEW')")
    public Map<String, String> getReceipt() {
        return service.getReceiptSettings();
    }

    @GetMapping("/public")
    public Map<String, String> getPublic() {
        return service.getPublicSettings();
    }

    @PutMapping
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'MANAGE_SETTINGS', 'SETTINGS_MANAGE')")
    public ResponseEntity<Map<String, String>> updateAll(@RequestBody Map<String, String> values) {
        service.updateAll(values);
        return ResponseEntity.ok(service.getAll());
    }
}
