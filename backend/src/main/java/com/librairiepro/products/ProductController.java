package com.librairiepro.products;

import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/products")
public class ProductController {

    private final ProductService service;
    private final BarcodeGeneratorService barcodeService;
    private final SkuGeneratorService skuService;

    public ProductController(ProductService service,
                            BarcodeGeneratorService barcodeService,
                            SkuGeneratorService skuService) {
        this.service = service;
        this.barcodeService = barcodeService;
        this.skuService = skuService;
    }

    @GetMapping
    public Page<ProductDto.Response> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long brandId,
            @RequestParam(required = false) Long warehouseId,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.search(q, categoryId, brandId, warehouseId, active, page, size);
    }

    @GetMapping("/{id}")
    public ProductDto.Response get(@PathVariable Long id) {
        return service.get(id);
    }

    @GetMapping("/barcode/{barcode}")
    public ProductDto.Response findByBarcode(@PathVariable String barcode) {
        return service.findByBarcode(barcode);
    }

    @GetMapping("/{id}/price-history")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'PRICES_MANAGE', 'PRODUCTS_MANAGE')")
    public java.util.List<ProductPriceHistory> getPriceHistory(@PathVariable Long id) {
        return service.getPriceHistory(id);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<ProductDto.Response> create(@Valid @RequestBody ProductDto.Request req) {
        return ResponseEntity.ok(service.create(req));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ProductDto.Response update(@PathVariable Long id, @Valid @RequestBody ProductDto.Request req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }

    // ===== Barcode utilities =====

    @GetMapping("/barcode/generate")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> generateBarcode() {
        String code = barcodeService.generateEan13();
        return Map.of(
                "barcode", code,
                "format", "EAN13",
                "valid", barcodeService.isValidEan13(code)
        );
    }

    @GetMapping("/barcode/from-sku")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> generateFromSku(@RequestParam String sku) {
        String code = barcodeService.generateFromSku(sku);
        return Map.of(
                "barcode", code,
                "format", "EAN13",
                "sku", sku,
                "valid", barcodeService.isValidEan13(code)
        );
    }

    @GetMapping("/barcode/check")
    public Map<String, Object> checkBarcode(@RequestParam String code) {
        boolean exists = false;
        try {
            exists = service.findByBarcode(code) != null;
        } catch (Exception e) {
            exists = false;
        }
        return Map.of(
                "code", code,
                "exists", exists,
                "validEan13", barcodeService.isValidEan13(code)
        );
    }

    // ===== SKU generation =====

    @GetMapping("/next-sku")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public Map<String, Object> nextSku(@RequestParam Long categoryId) {
        String sku = skuService.nextSku(categoryId);
        return Map.of(
                "sku", sku,
                "categoryId", categoryId
        );
    }
}
