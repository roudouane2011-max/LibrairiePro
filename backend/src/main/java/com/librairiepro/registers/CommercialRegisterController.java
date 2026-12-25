package com.librairiepro.registers;

import com.librairiepro.auth.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/api/commercial-registers", "/api/registers"})
public class CommercialRegisterController {

    private final CommercialRegisterService service;

    public CommercialRegisterController(CommercialRegisterService service) {
        this.service = service;
    }

    @GetMapping
    public List<CommercialRegisterDto.Response> list(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return service.listAll(activeOnly);
    }

    @GetMapping("/default")
    public CommercialRegisterDto.Response getDefault() {
        return service.getDefault();
    }

    @GetMapping("/active")
    public CommercialRegisterDto.Response getActive() {
        return service.getDefault();
    }

    /**
     * The numeric id pattern ({@code \d+}) ensures this mapping does NOT
     * swallow reserved keywords like {@code /active} or {@code /default}.
     */
    @GetMapping("/{id:\\d+}")
    public CommercialRegisterDto.Response get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<CommercialRegisterDto.Response> create(
            @Valid @RequestBody CommercialRegisterDto.Request req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return ResponseEntity.ok(service.create(req, userId));
    }

    @PutMapping("/{id:\\d+}")
    @PreAuthorize("hasRole('ADMIN')")
    public CommercialRegisterDto.Response update(
            @PathVariable Long id,
            @Valid @RequestBody CommercialRegisterDto.Request req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return service.update(id, req, userId);
    }

    @DeleteMapping("/{id:\\d+}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        service.delete(id, userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id:\\d+}/set-default")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> setDefault(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        service.setDefault(id, userId);
        return ResponseEntity.noContent().build();
    }

    // ─── Historical data management ───

    @GetMapping("/historical/summary")
    public CommercialRegisterDto.HistoricalSummary historicalSummary() {
        return service.getHistoricalSummary();
    }

    @GetMapping("/historical/unassigned")
    public Page<CommercialRegisterDto.UnassignedItem> listUnassigned(
            @RequestParam(name = "type", required = false) String type,
            @RequestParam(name = "entityType", required = false) String entityType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        String resolvedType = type != null && !type.isBlank() ? type
                : (entityType != null && !entityType.isBlank() ? entityType : "SALE");
        return service.listUnassigned(resolvedType, page, size);
    }

    @PostMapping("/historical/assign")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<Void> assignHistorical(
            @Valid @RequestBody CommercialRegisterDto.AssignHistoricalRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        service.assignHistorical(req, userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/historical/batch-assign")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<Void> batchAssignHistorical(
            @Valid @RequestBody CommercialRegisterDto.BatchAssignHistoricalRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        service.batchAssignHistorical(req, userId);
        return ResponseEntity.noContent().build();
    }
}
