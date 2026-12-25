package com.librairiepro.products;

import com.librairiepro.brands.Brand;
import com.librairiepro.categories.Category;
import com.librairiepro.inventory.Warehouse;
import com.librairiepro.units.Unit;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String sku;

    @Column(length = 50, unique = true)
    private String barcode;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(name = "name_ar", length = 200)
    private String nameAr;

    @Column(length = 1000)
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "brand_id")
    private Brand brand;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "unit_id")
    private Unit unit;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "warehouse_id")
    private Warehouse warehouse;

    @Column(name = "conversion_factor", nullable = false, precision = 12, scale = 3)
    private BigDecimal conversionFactor;

    @Column(name = "cost_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal costPrice;

    @Column(name = "sale_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal salePrice;

    @Column(name = "wholesale_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal wholesalePrice;

    @Column(name = "super_wholesale_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal superWholesalePrice;

    @Column(name = "demi_wholesale_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal demiWholesalePrice;

    @Column(name = "box_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal boxPrice;

    @Column(name = "retail_pricing_type", nullable = false, length = 20)
    private String retailPricingType;

    @Column(name = "retail_margin_rate", nullable = false, precision = 6, scale = 2)
    private BigDecimal retailMarginRate;

    @Column(name = "wholesale_pricing_type", nullable = false, length = 20)
    private String wholesalePricingType;

    @Column(name = "wholesale_margin_rate", nullable = false, precision = 6, scale = 2)
    private BigDecimal wholesaleMarginRate;

    @Column(name = "super_wholesale_pricing_type", nullable = false, length = 20)
    private String superWholesalePricingType;

    @Column(name = "super_wholesale_margin_rate", nullable = false, precision = 6, scale = 2)
    private BigDecimal superWholesaleMarginRate;

    @Column(name = "demi_wholesale_pricing_type", nullable = false, length = 20)
    private String demiWholesalePricingType;

    @Column(name = "demi_wholesale_margin_rate", nullable = false, precision = 6, scale = 2)
    private BigDecimal demiWholesaleMarginRate;

    @Column(name = "box_pricing_type", nullable = false, length = 20)
    private String boxPricingType;

    @Column(name = "box_margin_rate", nullable = false, precision = 6, scale = 2)
    private BigDecimal boxMarginRate;

    @Column(name = "min_profit_margin_rate", nullable = false, precision = 6, scale = 2)
    private BigDecimal minProfitMarginRate;

    @Column(name = "tax_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal taxRate;

    @Column(name = "track_stock", nullable = false)
    private Boolean trackStock;

    @Column(name = "min_stock", nullable = false, precision = 12, scale = 3)
    private BigDecimal minStock;

    @Column(name = "current_stock", nullable = false, precision = 12, scale = 3)
    private BigDecimal currentStock;

    @Column(length = 20)
    private String isbn;

    @Column(length = 200)
    private String author;

    @Column(length = 200)
    private String publisher;

    @Column(length = 20)
    private String language;

    private Integer pages;

    @Column(name = "publication_year")
    private Integer publicationYear;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(nullable = false)
    private Boolean active;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
        if (active == null) active = true;
        if (trackStock == null) trackStock = true;
        if (costPrice == null) costPrice = BigDecimal.ZERO;
        if (salePrice == null) salePrice = BigDecimal.ZERO;
        if (wholesalePrice == null) wholesalePrice = BigDecimal.ZERO;
        if (superWholesalePrice == null) superWholesalePrice = BigDecimal.ZERO;
        if (demiWholesalePrice == null) demiWholesalePrice = BigDecimal.ZERO;
        if (boxPrice == null) boxPrice = BigDecimal.ZERO;
        if (retailPricingType == null) retailPricingType = "MANUAL";
        if (retailMarginRate == null) retailMarginRate = BigDecimal.ZERO;
        if (wholesalePricingType == null) wholesalePricingType = "MANUAL";
        if (wholesaleMarginRate == null) wholesaleMarginRate = BigDecimal.ZERO;
        if (superWholesalePricingType == null) superWholesalePricingType = "MANUAL";
        if (superWholesaleMarginRate == null) superWholesaleMarginRate = BigDecimal.ZERO;
        if (demiWholesalePricingType == null) demiWholesalePricingType = "MANUAL";
        if (demiWholesaleMarginRate == null) demiWholesaleMarginRate = BigDecimal.ZERO;
        if (boxPricingType == null) boxPricingType = "MANUAL";
        if (boxMarginRate == null) boxMarginRate = BigDecimal.ZERO;
        if (minProfitMarginRate == null) minProfitMarginRate = BigDecimal.ZERO;
        if (taxRate == null) taxRate = BigDecimal.ZERO;
        if (minStock == null) minStock = BigDecimal.ZERO;
        if (currentStock == null) currentStock = BigDecimal.ZERO;
        if (conversionFactor == null) conversionFactor = BigDecimal.ONE;
    }

    @PreUpdate
    void preUpdate() { updatedAt = Instant.now(); }
}

