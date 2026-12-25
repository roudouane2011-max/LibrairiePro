package com.librairiepro.export;

import com.librairiepro.common.csv.CsvUtils;
import com.librairiepro.products.Product;
import com.librairiepro.products.ProductRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.*;

@RestController
@RequestMapping("/api/import")
public class ImportController {

    private final ProductRepository productRepository;

    public ImportController(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @PostMapping("/products.csv")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<Map<String, Object>> importProducts(@RequestParam("file") MultipartFile file) {
        int total = 0, imported = 0, updated = 0, skipped = 0;
        List<String> errors = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {

            String headerLine = reader.readLine();
            if (headerLine == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Empty file"));
            }

            // Expected header: SKU,Name,NameAr,Barcode,CostPrice,SalePrice,WholesalePrice,Stock,ISBN,Author,Publisher
            List<String> header = CsvUtils.parseLine(headerLine);
            Map<String, Integer> idx = new HashMap<>();
            for (int i = 0; i < header.size(); i++) {
                idx.put(header.get(i).trim().toLowerCase(), i);
            }

            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) continue;
                total++;
                try {
                    List<String> cols = CsvUtils.parseLine(line);
                    String sku = get(cols, idx, "sku");
                    String name = get(cols, idx, "name");
                    if (sku == null || sku.isBlank() || name == null || name.isBlank()) {
                        skipped++;
                        errors.add("Line " + total + ": SKU and Name required");
                        continue;
                    }

                    Optional<Product> existing = productRepository.findBySku(sku.trim().toUpperCase());
                    Product p = existing.orElseGet(() -> Product.builder().sku(sku.trim().toUpperCase()).build());

                    p.setName(name.trim());
                    p.setNameAr(nullSafe(get(cols, idx, "namear")));
                    p.setBarcode(nullSafe(get(cols, idx, "barcode")));
                    p.setCostPrice(parseDecimal(get(cols, idx, "costprice"), BigDecimal.ZERO));
                    p.setSalePrice(parseDecimal(get(cols, idx, "saleprice"), BigDecimal.ZERO));
                    p.setWholesalePrice(parseDecimal(get(cols, idx, "wholesaleprice"), BigDecimal.ZERO));
                    p.setTaxRate(parseDecimal(get(cols, idx, "taxrate"), BigDecimal.ZERO));
                    p.setIsbn(nullSafe(get(cols, idx, "isbn")));
                    p.setAuthor(nullSafe(get(cols, idx, "author")));
                    p.setPublisher(nullSafe(get(cols, idx, "publisher")));
                    p.setLanguage(nullSafe(get(cols, idx, "language")));
                    p.setPages(parseInt(get(cols, idx, "pages")));
                    p.setPublicationYear(parseInt(get(cols, idx, "year")));

                    // Optional stock (only applied on new products)
                    if (existing.isEmpty()) {
                        BigDecimal stock = parseDecimal(get(cols, idx, "stock"), BigDecimal.ZERO);
                        p.setCurrentStock(stock);
                        p.setMinStock(BigDecimal.ZERO);
                        p.setTrackStock(true);
                        p.setActive(true);
                    }

                    productRepository.save(p);
                    if (existing.isPresent()) updated++;
                    else imported++;
                } catch (Exception e) {
                    skipped++;
                    errors.add("Line " + total + ": " + e.getMessage());
                }
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("total", total);
        result.put("imported", imported);
        result.put("updated", updated);
        result.put("skipped", skipped);
        result.put("errors", errors.stream().limit(20).toList());
        return ResponseEntity.ok(result);
    }

    private String get(List<String> cols, Map<String, Integer> idx, String key) {
        Integer i = idx.get(key);
        if (i == null || i >= cols.size()) return null;
        return cols.get(i);
    }

    private String nullSafe(String s) {
        if (s == null || s.isBlank()) return null;
        return s.trim();
    }

    private BigDecimal parseDecimal(String s, BigDecimal def) {
        if (s == null || s.isBlank()) return def;
        try { return new BigDecimal(s.trim()); } catch (Exception e) { return def; }
    }

    private Integer parseInt(String s) {
        if (s == null || s.isBlank()) return null;
        try { return Integer.parseInt(s.trim()); } catch (Exception e) { return null; }
    }
}
