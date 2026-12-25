package com.librairiepro.returns;

import com.librairiepro.auth.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/returns")
public class ReturnsController {

    private final ReturnsService service;
    public ReturnsController(ReturnsService service) { this.service = service; }

    // Sale returns
    @GetMapping("/sales")
    public Page<ReturnsDto.SaleReturnResponse> listSaleReturns(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.listSaleReturns(page, size);
    }

    @PostMapping("/sales")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','CASHIER')")
    public ResponseEntity<ReturnsDto.SaleReturnResponse> createSaleReturn(
            @Valid @RequestBody ReturnsDto.CreateSaleReturnRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return ResponseEntity.ok(service.createSaleReturn(req, userId));
    }

    // Purchase returns
    @GetMapping("/purchases")
    public Page<ReturnsDto.PurchaseReturnResponse> listPurchaseReturns(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.listPurchaseReturns(page, size);
    }

    @PostMapping("/purchases")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<ReturnsDto.PurchaseReturnResponse> createPurchaseReturn(
            @Valid @RequestBody ReturnsDto.CreatePurchaseReturnRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return ResponseEntity.ok(service.createPurchaseReturn(req, userId));
    }

    // Customer payments
    @GetMapping("/customer-payments")
    public List<ReturnsDto.CustomerPaymentResponse> listCustomerPayments(
            @RequestParam(required = false) Long customerId) {
        return service.listCustomerPayments(customerId);
    }

    @PostMapping("/customer-payments")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','CASHIER')")
    public ReturnsDto.CustomerPaymentResponse recordCustomerPayment(
            @Valid @RequestBody ReturnsDto.CustomerPaymentRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal == null ? null : principal.getUser().getId();
        return service.recordCustomerPayment(req, userId);
    }
}
