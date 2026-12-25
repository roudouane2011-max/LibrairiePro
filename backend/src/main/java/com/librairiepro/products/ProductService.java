package com.librairiepro.products;

import com.librairiepro.brands.Brand;
import com.librairiepro.brands.BrandRepository;
import com.librairiepro.categories.Category;
import com.librairiepro.categories.CategoryRepository;
import com.librairiepro.units.Unit;
import com.librairiepro.units.UnitRepository;
import com.librairiepro.inventory.ProductWarehouseStock;
import com.librairiepro.inventory.ProductWarehouseStockRepository;
import com.librairiepro.inventory.Warehouse;
import com.librairiepro.inventory.WarehouseRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@Transactional
public class ProductService {

    private final ProductRepository repository;
    private final ProductBarcodeRepository barcodeRepository;
    private final CategoryRepository categoryRepository;
    private final BrandRepository brandRepository;
    private final UnitRepository unitRepository;
    private final WarehouseRepository warehouseRepository;
    private final ProductWarehouseStockRepository warehouseStockRepository;
    private final ProductPriceHistoryRepository priceHistoryRepository;

    public ProductService(ProductRepository repository,
                          ProductBarcodeRepository barcodeRepository,
                          CategoryRepository categoryRepository,
                          BrandRepository brandRepository,
                          UnitRepository unitRepository,
                          WarehouseRepository warehouseRepository,
                          ProductWarehouseStockRepository warehouseStockRepository,
                          ProductPriceHistoryRepository priceHistoryRepository) {
        this.repository = repository;
        this.barcodeRepository = barcodeRepository;
        this.categoryRepository = categoryRepository;
        this.brandRepository = brandRepository;
        this.unitRepository = unitRepository;
        this.warehouseRepository = warehouseRepository;
        this.warehouseStockRepository = warehouseStockRepository;
        this.priceHistoryRepository = priceHistoryRepository;
    }

    @Transactional(readOnly = true)
    public Page<ProductDto.Response> search(String q, Long categoryId, Long brandId,
                                            Long warehouseId, Boolean active, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("name").ascending());
        return repository.search(
                (q == null || q.isBlank()) ? "" : q.trim(),
                categoryId, brandId, warehouseId, active, pageable
        ).map(p -> toResponse(p, warehouseId));
    }

    @Transactional(readOnly = true)
    public Page<ProductDto.Response> search(String q, Long categoryId, Long brandId,
                                            Boolean active, int page, int size) {
        return search(q, categoryId, brandId, null, active, page, size);
    }

    @Transactional(readOnly = true)
    public ProductDto.Response get(Long id) {
        Product p = find(id);
        if (Boolean.FALSE.equals(p.getActive())) {
            throw new IllegalArgumentException("Product not found: " + id);
        }
        return toResponse(p, null);
    }

    @Transactional(readOnly = true)
    public ProductDto.Response findByBarcode(String barcode) {
        Product p = repository.findByBarcode(barcode)
                .orElseThrow(() -> new IllegalArgumentException("Product not found with barcode: " + barcode));
        return toResponse(p, null);
    }

    @Transactional(readOnly = true)
    public java.util.List<ProductPriceHistory> getPriceHistory(Long productId) {
        return priceHistoryRepository.findByProductIdOrderByChangedAtDesc(productId);
    }

    public ProductDto.Response create(ProductDto.Request req) {
        String sku = req.sku().trim().toUpperCase();
        if (repository.existsBySku(sku)) {
            throw new IllegalArgumentException("SKU already exists: " + sku);
        }
        String barcode = blankToNull(req.barcode());
        if (barcode != null && repository.existsByBarcode(barcode)) {
            throw new IllegalArgumentException("Barcode already exists: " + barcode);
        }

        Warehouse warehouse = null;
        if (req.warehouseId() != null) {
            warehouse = warehouseRepository.findById(req.warehouseId())
                    .orElseThrow(() -> new IllegalArgumentException("المستودع غير موجود برقم: " + req.warehouseId()));
        } else {
            warehouse = warehouseRepository.findByIsDefaultTrue().orElse(null);
        }

        Product p = Product.builder()
                .sku(sku)
                .barcode(barcode)
                .name(req.name())
                .nameAr(req.nameAr())
                .description(req.description())
                .costPrice(nz(req.costPrice()))
                .salePrice(nz(req.salePrice()))
                .wholesalePrice(nz(req.wholesalePrice()))
                .superWholesalePrice(nz(req.superWholesalePrice()))
                .demiWholesalePrice(nz(req.demiWholesalePrice()))
                .boxPrice(nz(req.boxPrice()))
                .retailPricingType(strDefault(req.retailPricingType(), "MANUAL"))
                .retailMarginRate(nz(req.retailMarginRate()))
                .wholesalePricingType(strDefault(req.wholesalePricingType(), "MANUAL"))
                .wholesaleMarginRate(nz(req.wholesaleMarginRate()))
                .superWholesalePricingType(strDefault(req.superWholesalePricingType(), "MANUAL"))
                .superWholesaleMarginRate(nz(req.superWholesaleMarginRate()))
                .demiWholesalePricingType(strDefault(req.demiWholesalePricingType(), "MANUAL"))
                .demiWholesaleMarginRate(nz(req.demiWholesaleMarginRate()))
                .boxPricingType(strDefault(req.boxPricingType(), "MANUAL"))
                .boxMarginRate(nz(req.boxMarginRate()))
                .minProfitMarginRate(nz(req.minProfitMarginRate()))
                .taxRate(nz(req.taxRate()))
                .conversionFactor(req.conversionFactor() == null ? BigDecimal.ONE : req.conversionFactor())
                .trackStock(req.trackStock() == null ? Boolean.TRUE : req.trackStock())
                .minStock(nz(req.minStock()))
                .currentStock(BigDecimal.ZERO)
                .isbn(blankToNull(req.isbn()))
                .author(req.author())
                .publisher(req.publisher())
                .language(req.language())
                .pages(req.pages())
                .publicationYear(req.publicationYear())
                .imageUrl(req.imageUrl())
                .active(req.active() == null ? Boolean.TRUE : req.active())
                .warehouse(warehouse)
                .build();

        if (req.categoryId() != null) p.setCategory(findCategory(req.categoryId()));
        if (req.brandId() != null)    p.setBrand(findBrand(req.brandId()));
        if (req.unitId() != null)     p.setUnit(findUnit(req.unitId()));

        Product saved = repository.save(p);

        if (warehouse != null) {
            ProductWarehouseStock stock = ProductWarehouseStock.builder()
                    .productId(saved.getId())
                    .warehouseId(warehouse.getId())
                    .quantity(saved.getCurrentStock() == null ? BigDecimal.ZERO : saved.getCurrentStock())
                    .minStock(saved.getMinStock() == null ? BigDecimal.ZERO : saved.getMinStock())
                    .build();
            warehouseStockRepository.save(stock);
        }

        // Log initial price creation
        priceHistoryRepository.save(ProductPriceHistory.builder()
                .productId(saved.getId())
                .changedAt(java.time.Instant.now())
                .changedBy(getCurrentUsername())
                .newCostPrice(saved.getCostPrice())
                .newSalePrice(saved.getSalePrice())
                .newWholesalePrice(saved.getWholesalePrice())
                .newSuperWholesalePrice(saved.getSuperWholesalePrice())
                .newDemiWholesalePrice(saved.getDemiWholesalePrice())
                .newBoxPrice(saved.getBoxPrice())
                .reason("تحديد الأسعار الأولية عند إنشاء المنتج")
                .build());

        return toResponse(saved, null);
    }

    public ProductDto.Response update(Long id, ProductDto.Request req) {
        Product p = find(id);

        String newSku = req.sku().trim().toUpperCase();
        if (!newSku.equals(p.getSku()) && repository.existsBySku(newSku)) {
            throw new IllegalArgumentException("SKU already exists: " + newSku);
        }
        String newBarcode = blankToNull(req.barcode());
        if (newBarcode != null && !newBarcode.equals(p.getBarcode())
                && repository.existsByBarcode(newBarcode)) {
            throw new IllegalArgumentException("Barcode already exists: " + newBarcode);
        }

        BigDecimal oldCost = p.getCostPrice();
        BigDecimal oldSale = p.getSalePrice();
        BigDecimal oldWholesale = p.getWholesalePrice();
        BigDecimal oldSuperWholesale = p.getSuperWholesalePrice();
        BigDecimal oldDemiWholesale = p.getDemiWholesalePrice();
        BigDecimal oldBox = p.getBoxPrice();

        BigDecimal newCost = nz(req.costPrice());
        BigDecimal newSale = nz(req.salePrice());
        BigDecimal newWholesale = nz(req.wholesalePrice());
        BigDecimal newSuperWholesale = nz(req.superWholesalePrice());
        BigDecimal newDemiWholesale = nz(req.demiWholesalePrice());
        BigDecimal newBox = nz(req.boxPrice());

        boolean priceChanged = (oldCost == null || oldCost.compareTo(newCost) != 0)
                || (oldSale == null || oldSale.compareTo(newSale) != 0)
                || (oldWholesale == null || oldWholesale.compareTo(newWholesale) != 0)
                || (oldSuperWholesale == null || oldSuperWholesale.compareTo(newSuperWholesale) != 0)
                || (oldDemiWholesale == null || oldDemiWholesale.compareTo(newDemiWholesale) != 0)
                || (oldBox == null || oldBox.compareTo(newBox) != 0);

        if (priceChanged) {
            priceHistoryRepository.save(ProductPriceHistory.builder()
                    .productId(p.getId())
                    .changedAt(java.time.Instant.now())
                    .changedBy(getCurrentUsername())
                    .oldCostPrice(oldCost)
                    .newCostPrice(newCost)
                    .oldSalePrice(oldSale)
                    .newSalePrice(newSale)
                    .oldWholesalePrice(oldWholesale)
                    .newWholesalePrice(newWholesale)
                    .oldSuperWholesalePrice(oldSuperWholesale)
                    .newSuperWholesalePrice(newSuperWholesale)
                    .oldDemiWholesalePrice(oldDemiWholesale)
                    .newDemiWholesalePrice(newDemiWholesale)
                    .oldBoxPrice(oldBox)
                    .newBoxPrice(newBox)
                    .reason("تحديث أسعار المنتج")
                    .build());
        }

        p.setSku(newSku);
        p.setBarcode(newBarcode);
        p.setName(req.name());
        p.setNameAr(req.nameAr());
        p.setDescription(req.description());
        p.setCostPrice(newCost);
        p.setSalePrice(newSale);
        p.setWholesalePrice(newWholesale);
        p.setSuperWholesalePrice(newSuperWholesale);
        p.setDemiWholesalePrice(newDemiWholesale);
        p.setBoxPrice(newBox);
        p.setRetailPricingType(strDefault(req.retailPricingType(), "MANUAL"));
        p.setRetailMarginRate(nz(req.retailMarginRate()));
        p.setWholesalePricingType(strDefault(req.wholesalePricingType(), "MANUAL"));
        p.setWholesaleMarginRate(nz(req.wholesaleMarginRate()));
        p.setSuperWholesalePricingType(strDefault(req.superWholesalePricingType(), "MANUAL"));
        p.setSuperWholesaleMarginRate(nz(req.superWholesaleMarginRate()));
        p.setDemiWholesalePricingType(strDefault(req.demiWholesalePricingType(), "MANUAL"));
        p.setDemiWholesaleMarginRate(nz(req.demiWholesaleMarginRate()));
        p.setBoxPricingType(strDefault(req.boxPricingType(), "MANUAL"));
        p.setBoxMarginRate(nz(req.boxMarginRate()));
        p.setMinProfitMarginRate(nz(req.minProfitMarginRate()));
        p.setTaxRate(nz(req.taxRate()));
        if (req.trackStock() != null) p.setTrackStock(req.trackStock());
        if (req.conversionFactor() != null) p.setConversionFactor(req.conversionFactor());
        p.setMinStock(nz(req.minStock()));
        p.setIsbn(blankToNull(req.isbn()));
        p.setAuthor(req.author());
        p.setPublisher(req.publisher());
        p.setLanguage(req.language());
        p.setPages(req.pages());
        p.setPublicationYear(req.publicationYear());
        p.setImageUrl(req.imageUrl());
        if (req.active() != null) p.setActive(req.active());

        if (req.categoryId() == null) p.setCategory(null); else p.setCategory(findCategory(req.categoryId()));
        if (req.brandId() == null)    p.setBrand(null);    else p.setBrand(findBrand(req.brandId()));
        if (req.unitId() == null)     p.setUnit(null);     else p.setUnit(findUnit(req.unitId()));

        if (req.warehouseId() != null) {
            Warehouse newWh = warehouseRepository.findById(req.warehouseId())
                    .orElseThrow(() -> new IllegalArgumentException("المستودع غير موجود برقم: " + req.warehouseId()));
            p.setWarehouse(newWh);
            var existingStock = warehouseStockRepository.findByProductIdAndWarehouseId(p.getId(), newWh.getId());
            if (existingStock.isEmpty()) {
                warehouseStockRepository.save(ProductWarehouseStock.builder()
                        .productId(p.getId())
                        .warehouseId(newWh.getId())
                        .quantity(p.getCurrentStock() == null ? BigDecimal.ZERO : p.getCurrentStock())
                        .minStock(p.getMinStock() == null ? BigDecimal.ZERO : p.getMinStock())
                        .build());
            }
        }

        return toResponse(repository.save(p), null);
    }

    /**
     * Soft-delete: sets active=false instead of removing the row.
     *
     * <p>Hard deletion would break historical sales, purchases, and accounting entries
     * that reference the product. Keeping the row preserves referential integrity.
     */
    public void delete(Long id) {
        Product p = find(id);
        p.setActive(false);
        repository.save(p);
    }

    // ---------- helpers ----------

    private Product find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Product not found: " + id));
    }

    private Category findCategory(Long id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Category not found: " + id));
    }

    private Brand findBrand(Long id) {
        return brandRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Brand not found: " + id));
    }

    private Unit findUnit(Long id) {
        return unitRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Unit not found: " + id));
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private BigDecimal nz(BigDecimal v) {
        return v == null ? BigDecimal.ZERO : v;
    }

    private String strDefault(String val, String def) {
        return (val == null || val.isBlank()) ? def : val.trim().toUpperCase();
    }

    private String getCurrentUsername() {
        try {
            var auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())) {
                return auth.getName();
            }
        } catch (Exception e) {}
        return "SYSTEM";
    }

    private ProductDto.Response toResponse(Product p, Long warehouseId) {
        BigDecimal stock = p.getCurrentStock() == null ? BigDecimal.ZERO : p.getCurrentStock();
        BigDecimal minStock = p.getMinStock() == null ? BigDecimal.ZERO : p.getMinStock();
        if (warehouseId != null) {
            var pws = warehouseStockRepository.findByProductIdAndWarehouseId(p.getId(), warehouseId);
            if (pws.isPresent()) {
                stock = pws.get().getQuantity();
                minStock = pws.get().getMinStock();
            } else {
                stock = BigDecimal.ZERO;
            }
        }

        return new ProductDto.Response(
                p.getId(),
                p.getSku(),
                p.getBarcode(),
                p.getName(),
                p.getNameAr(),
                p.getDescription(),
                p.getCategory() == null ? null : p.getCategory().getId(),
                p.getCategory() == null ? null : p.getCategory().getName(),
                p.getBrand()    == null ? null : p.getBrand().getId(),
                p.getBrand()    == null ? null : p.getBrand().getName(),
                p.getUnit()     == null ? null : p.getUnit().getId(),
                p.getUnit()     == null ? null : p.getUnit().getName(),
                p.getUnit()     == null ? null : p.getUnit().getSymbol(),
                p.getConversionFactor(),
                p.getWarehouse() == null ? null : p.getWarehouse().getId(),
                p.getWarehouse() == null ? null : p.getWarehouse().getName(),
                p.getCostPrice(),
                p.getSalePrice(),
                p.getWholesalePrice(),
                p.getSuperWholesalePrice(),
                p.getDemiWholesalePrice(),
                p.getBoxPrice(),
                p.getRetailPricingType(),
                p.getRetailMarginRate(),
                p.getWholesalePricingType(),
                p.getWholesaleMarginRate(),
                p.getSuperWholesalePricingType(),
                p.getSuperWholesaleMarginRate(),
                p.getDemiWholesalePricingType(),
                p.getDemiWholesaleMarginRate(),
                p.getBoxPricingType(),
                p.getBoxMarginRate(),
                p.getMinProfitMarginRate(),
                p.getTaxRate(),
                p.getTrackStock(),
                minStock,
                stock,
                p.getIsbn(),
                p.getAuthor(),
                p.getPublisher(),
                p.getLanguage(),
                p.getPages(),
                p.getPublicationYear(),
                p.getImageUrl(),
                p.getActive(),
                p.getCreatedAt(),
                p.getUpdatedAt()
        );
    }
}



