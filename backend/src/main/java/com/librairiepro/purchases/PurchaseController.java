package com.librairiepro.purchases;

import com.librairiepro.auth.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/purchases")
public class PurchaseController {

    private final PurchaseService service;
    public PurchaseController(PurchaseService service) { this.service = service; }

    @GetMapping
    public Page<PurchaseDto.Response> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long supplierId,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.search(q, supplierId, status, page, size);
    }

    @GetMapping("/{id}")
    public PurchaseDto.Response get(@PathVariable Long id) { return service.get(id); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<PurchaseDto.Response> create(
            @Valid @RequestBody PurchaseDto.CreateRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return ResponseEntity.ok(service.create(req, userId));
    }

    @PostMapping("/{id}/receive")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public PurchaseDto.Response receive(
            @PathVariable Long id,
            @Valid @RequestBody PurchaseDto.ReceiveRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return service.receive(id, req, userId);
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public PurchaseDto.Response cancel(@PathVariable Long id) {
        service.cancel(id);
        return service.get(id);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    // Payments
    @GetMapping("/payments")
    public List<PurchaseDto.PaymentResponse> payments(@RequestParam(required = false) Long supplierId) {
        return service.listPayments(supplierId);
    }

    @PostMapping("/payments")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public PurchaseDto.PaymentResponse recordPayment(
            @Valid @RequestBody PurchaseDto.PaymentRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return service.recordPayment(req, userId);
    }
}
