package com.librairiepro.inventory;

import com.librairiepro.auth.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService service;

    public InventoryController(InventoryService service) {
        this.service = service;
    }

    @PostMapping("/adjust-to")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public InventoryDto.MovementResponse adjustTo(
            @Valid @RequestBody InventoryDto.AdjustRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return service.adjustTo(req, userId);
    }

    @PostMapping("/adjust-by")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public InventoryDto.MovementResponse adjustBy(
            @Valid @RequestBody InventoryDto.AdjustDeltaRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return service.adjustBy(req, userId);
    }

    @GetMapping("/movements")
    public Page<InventoryDto.MovementResponse> movements(
            @RequestParam(required = false) Long productId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return service.listMovements(productId, page, size);
    }

    @GetMapping("/summary")
    public InventoryDto.InventorySummaryResponse summary(
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) String q) {
        return service.getSummary(warehouseId, q);
    }

    @GetMapping("/export/excel")
    public ResponseEntity<byte[]> exportExcel(
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) String q) throws IOException {
        byte[] bytes = service.exportExcel(warehouseId, q);
        String filename = "inventory-report-" + LocalDate.now() + ".xlsx";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
        headers.set(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"");
        headers.setContentLength(bytes.length);

        return ResponseEntity.ok().headers(headers).body(bytes);
    }
}
