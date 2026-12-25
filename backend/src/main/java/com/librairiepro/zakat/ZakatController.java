package com.librairiepro.zakat;

import com.librairiepro.auth.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/zakat")
public class ZakatController {

    private final ZakatService service;

    public ZakatController(ZakatService service) {
        this.service = service;
    }

    @GetMapping("/settings")
    public ZakatDtos.SettingsDto getSettings() {
        return service.getSettings();
    }

    @PutMapping("/settings")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ZakatDtos.SettingsDto updateSettings(@RequestBody ZakatDtos.UpdateSettingsRequest req) {
        return service.updateSettings(req);
    }

    @GetMapping("/estimate")
    public ZakatDtos.EstimateDto estimate(@RequestParam(required = false) BigDecimal cashValue) {
        return service.estimate(cashValue);
    }

    @PostMapping("/records")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ZakatDtos.RecordDto create(
            @RequestBody ZakatDtos.CreateRecordRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return service.createRecord(req, userId);
    }

    @GetMapping("/records")
    public Page<ZakatDtos.RecordDto> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.listRecords(page, size);
    }

    @PostMapping("/records/{id}/payment")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ZakatDtos.RecordDto recordPayment(
            @PathVariable Long id,
            @RequestBody @Valid ZakatDtos.PaymentRequest req) {
        return service.recordPayment(id, req);
    }

    @DeleteMapping("/records/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        service.deleteRecord(id);
    }
}
