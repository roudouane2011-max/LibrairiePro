package com.librairiepro.sales;

import com.librairiepro.auth.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/api/sales")
public class SalesController {

    private final SalesService service;
    public SalesController(SalesService service) { this.service = service; }

    @GetMapping
    public Page<SaleDto.SaleResponse> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) Long commercialRegisterId,
            @RequestParam(required = false) String channel,
            @RequestParam(required = false) String docType,
            @RequestParam(required = false) String paymentMethod,
            @RequestParam(required = false) Boolean isCanceled,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.searchAdvanced(q, customerId, commercialRegisterId, channel, docType, paymentMethod, isCanceled, from, to, page, size);
    }

    @GetMapping("/summary")
    public SaleDto.SummaryResponse summary(
            @RequestParam(required = false) String channel,
            @RequestParam(required = false) Long commercialRegisterId,
            @RequestParam(required = false) String docType,
            @RequestParam(required = false) String paymentMethod,
            @RequestParam(required = false) Boolean isCanceled,
            @RequestParam(required = false) Instant from,
            @RequestParam(required = false) Instant to) {
        return service.getSummary(channel, commercialRegisterId, docType, paymentMethod, isCanceled, from, to);
    }

    @GetMapping("/{id}")
    public SaleDto.SaleResponse get(@PathVariable Long id) { return service.get(id); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','CASHIER')")
    public ResponseEntity<SaleDto.SaleResponse> create(
            @Valid @RequestBody SaleDto.CreateRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return ResponseEntity.ok(service.create(req, userId));
    }

    @PostMapping("/{id}/convert-proforma")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','CASHIER')")
    public ResponseEntity<SaleDto.SaleResponse> convertProforma(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return ResponseEntity.ok(service.convertProformaToFinal(id, userId));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<SaleDto.SaleResponse> cancel(
            @PathVariable Long id,
            @RequestBody(required = false) SaleDto.CancelRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        String reason = req != null ? req.reason() : "إلغاء الفاتورة من قبل الإدارة";
        return ResponseEntity.ok(service.cancel(id, reason, userId));
    }
}
