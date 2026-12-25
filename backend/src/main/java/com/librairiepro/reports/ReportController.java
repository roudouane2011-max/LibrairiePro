package com.librairiepro.reports;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/reports")
@PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'VIEW_REPORTS', 'REPORTS_FINANCIAL_VIEW', 'REPORTS_MANAGEMENT_VIEW')")
public class ReportController {

    private final ReportService service;
    public ReportController(ReportService service) { this.service = service; }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() { return service.dashboard(); }

    @GetMapping("/daily-sales")
    public List<Map<String, Object>> dailySales(@RequestParam(defaultValue = "30") int days) {
        return service.dailySales(days);
    }

    @GetMapping("/top-products")
    public List<Map<String, Object>> topProducts(@RequestParam(defaultValue = "10") int limit) {
        return service.topProducts(limit);
    }

    @GetMapping("/low-stock")
    public List<Map<String, Object>> lowStock(@RequestParam(defaultValue = "50") int threshold) {
        return service.lowStock(threshold);
    }

    @GetMapping("/stock-valuation")
    public Map<String, Object> stockValuation() { return service.stockValuation(); }
}
