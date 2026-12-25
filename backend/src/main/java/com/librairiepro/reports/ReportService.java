package com.librairiepro.reports;

import com.librairiepro.customers.CustomerRepository;
import com.librairiepro.products.Product;
import com.librairiepro.products.ProductRepository;
import com.librairiepro.sales.Sale;
import com.librairiepro.sales.SaleItem;
import com.librairiepro.sales.SaleItemRepository;
import com.librairiepro.sales.SaleRepository;
import com.librairiepro.suppliers.SupplierRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class ReportService {

    private final SaleRepository saleRepository;
    private final SaleItemRepository saleItemRepository;
    private final ProductRepository productRepository;
    private final CustomerRepository customerRepository;
    private final SupplierRepository supplierRepository;

    public ReportService(SaleRepository saleRepository,
                         SaleItemRepository saleItemRepository,
                         ProductRepository productRepository,
                         CustomerRepository customerRepository,
                         SupplierRepository supplierRepository) {
        this.saleRepository = saleRepository;
        this.saleItemRepository = saleItemRepository;
        this.productRepository = productRepository;
        this.customerRepository = customerRepository;
        this.supplierRepository = supplierRepository;
    }

    /** Dashboard KPIs */
    public Map<String, Object> dashboard() {
        Instant startOfDay = LocalDate.now().atStartOfDay(ZoneId.systemDefault()).toInstant();
        Instant endOfDay = startOfDay.plusSeconds(86400);
        Instant startOfMonth = LocalDate.now().withDayOfMonth(1).atStartOfDay(ZoneId.systemDefault()).toInstant();

        List<Sale> allSales = saleRepository.findAll();

        List<Sale> todaySales = allSales.stream()
                .filter(s -> s.getCreatedAt() != null
                        && !s.getCreatedAt().isBefore(startOfDay)
                        && s.getCreatedAt().isBefore(endOfDay))
                .toList();

        List<Sale> monthSales = allSales.stream()
                .filter(s -> s.getCreatedAt() != null && !s.getCreatedAt().isBefore(startOfMonth))
                .toList();

        BigDecimal todayRevenue = todaySales.stream().map(Sale::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal monthRevenue = monthSales.stream().map(Sale::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add);

        long totalProducts = productRepository.count();
        long totalCustomers = customerRepository.count();
        long totalSuppliers = supplierRepository.count();

        long lowStockCount = productRepository.findAll().stream()
                .filter(p -> Boolean.TRUE.equals(p.getTrackStock())
                        && p.getCurrentStock().compareTo(p.getMinStock()) <= 0)
                .count();

        BigDecimal totalCustomerDebt = customerRepository.findAll().stream()
                .map(c -> c.getCurrentDebt() == null ? BigDecimal.ZERO : c.getCurrentDebt())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalSupplierDebt = supplierRepository.findAll().stream()
                .map(s -> s.getCurrentDebt() == null ? BigDecimal.ZERO : s.getCurrentDebt())
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("todayRevenue", todayRevenue);
        result.put("todaySalesCount", todaySales.size());
        result.put("monthRevenue", monthRevenue);
        result.put("monthSalesCount", monthSales.size());
        result.put("totalProducts", totalProducts);
        result.put("totalCustomers", totalCustomers);
        result.put("totalSuppliers", totalSuppliers);
        result.put("lowStockCount", lowStockCount);
        result.put("totalCustomerDebt", totalCustomerDebt);
        result.put("totalSupplierDebt", totalSupplierDebt);
        return result;
    }

    /** Sales summary by day for the last N days */
    public List<Map<String, Object>> dailySales(int days) {
        LocalDate today = LocalDate.now();
        LocalDate start = today.minusDays(days - 1);

        Map<LocalDate, BigDecimal> byDay = new LinkedHashMap<>();
        Map<LocalDate, Integer> countByDay = new LinkedHashMap<>();
        for (int i = 0; i < days; i++) {
            LocalDate d = start.plusDays(i);
            byDay.put(d, BigDecimal.ZERO);
            countByDay.put(d, 0);
        }

        Instant startInstant = start.atStartOfDay(ZoneId.systemDefault()).toInstant();
        saleRepository.findAll().stream()
                .filter(s -> s.getCreatedAt() != null && !s.getCreatedAt().isBefore(startInstant))
                .forEach(s -> {
                    LocalDate d = s.getCreatedAt().atZone(ZoneId.systemDefault()).toLocalDate();
                    if (byDay.containsKey(d)) {
                        byDay.put(d, byDay.get(d).add(s.getTotal()));
                        countByDay.put(d, countByDay.get(d) + 1);
                    }
                });

        List<Map<String, Object>> result = new ArrayList<>();
        for (LocalDate d : byDay.keySet()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("date", d.toString());
            row.put("total", byDay.get(d));
            row.put("count", countByDay.get(d));
            result.add(row);
        }
        return result;
    }

    /** Top selling products */
    public List<Map<String, Object>> topProducts(int limit) {
        List<SaleItem> all = saleItemRepository.findAll();
        Map<Long, BigDecimal> qtyByProduct = new HashMap<>();
        Map<Long, BigDecimal> revenueByProduct = new HashMap<>();
        Map<Long, String> nameByProduct = new HashMap<>();

        for (SaleItem it : all) {
            if (it.getProductId() == null) continue;
            qtyByProduct.merge(it.getProductId(), it.getQuantity(), BigDecimal::add);
            revenueByProduct.merge(it.getProductId(), it.getLineTotal(), BigDecimal::add);
            nameByProduct.putIfAbsent(it.getProductId(), it.getProductName());
        }

        return qtyByProduct.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .limit(limit)
                .map(e -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("productId", e.getKey());
                    row.put("name", nameByProduct.get(e.getKey()));
                    row.put("quantity", e.getValue());
                    row.put("revenue", revenueByProduct.get(e.getKey()));
                    return row;
                })
                .collect(Collectors.toList());
    }

    /** Low stock products */
    public List<Map<String, Object>> lowStock(int threshold) {
        return productRepository.findAll().stream()
                .filter(p -> Boolean.TRUE.equals(p.getTrackStock())
                        && p.getCurrentStock().compareTo(p.getMinStock()) <= 0)
                .sorted(Comparator.comparing(Product::getCurrentStock))
                .limit(threshold)
                .map(p -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", p.getId());
                    row.put("sku", p.getSku());
                    row.put("name", p.getName());
                    row.put("currentStock", p.getCurrentStock());
                    row.put("minStock", p.getMinStock());
                    row.put("unitSymbol", p.getUnit() == null ? null : p.getUnit().getSymbol());
                    return row;
                })
                .collect(Collectors.toList());
    }

    /** Stock valuation */
    public Map<String, Object> stockValuation() {
        List<Product> products = productRepository.findAll();
        BigDecimal totalCost = BigDecimal.ZERO;
        BigDecimal totalRetail = BigDecimal.ZERO;

        for (Product p : products) {
            if (!Boolean.TRUE.equals(p.getTrackStock())) continue;
            BigDecimal qty = p.getCurrentStock();
            totalCost = totalCost.add(qty.multiply(p.getCostPrice()));
            totalRetail = totalRetail.add(qty.multiply(p.getSalePrice()));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalCostValue", totalCost.setScale(2, RoundingMode.HALF_UP));
        result.put("totalRetailValue", totalRetail.setScale(2, RoundingMode.HALF_UP));
        result.put("potentialProfit", totalRetail.subtract(totalCost).setScale(2, RoundingMode.HALF_UP));
        result.put("productsCount", products.size());
        return result;
    }
}

