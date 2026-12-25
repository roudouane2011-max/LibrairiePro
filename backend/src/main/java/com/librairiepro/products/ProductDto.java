package com.librairiepro.products;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

public class ProductDto {

    public record Response(
            Long id,
            String sku,
            String barcode,
            String name,
            String nameAr,
            String description,

            Long categoryId,
            String categoryName,
            Long brandId,
            String brandName,
            Long unitId,
            String unitName,
            String unitSymbol,
            BigDecimal conversionFactor,

            Long warehouseId,
            String warehouseName,

            BigDecimal costPrice,
            BigDecimal salePrice,
            BigDecimal wholesalePrice,
            BigDecimal superWholesalePrice,
            BigDecimal demiWholesalePrice,
            BigDecimal boxPrice,

            String retailPricingType,
            BigDecimal retailMarginRate,
            String wholesalePricingType,
            BigDecimal wholesaleMarginRate,
            String superWholesalePricingType,
            BigDecimal superWholesaleMarginRate,
            String demiWholesalePricingType,
            BigDecimal demiWholesaleMarginRate,
            String boxPricingType,
            BigDecimal boxMarginRate,
            BigDecimal minProfitMarginRate,

            BigDecimal taxRate,

            Boolean trackStock,
            BigDecimal minStock,
            BigDecimal currentStock,

            String isbn,
            String author,
            String publisher,
            String language,
            Integer pages,
            Integer publicationYear,

            String imageUrl,
            Boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record Request(
            @NotBlank @Size(max = 50)  String sku,
            @Size(max = 50)  String barcode,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 200) String nameAr,
            @Size(max = 1000) String description,

            Long categoryId,
            Long brandId,
            Long unitId,
            Long warehouseId,
            BigDecimal conversionFactor,

            @NotNull BigDecimal costPrice,
            @NotNull BigDecimal salePrice,
            BigDecimal wholesalePrice,
            BigDecimal superWholesalePrice,
            BigDecimal demiWholesalePrice,
            BigDecimal boxPrice,

            String retailPricingType,
            BigDecimal retailMarginRate,
            String wholesalePricingType,
            BigDecimal wholesaleMarginRate,
            String superWholesalePricingType,
            BigDecimal superWholesaleMarginRate,
            String demiWholesalePricingType,
            BigDecimal demiWholesaleMarginRate,
            String boxPricingType,
            BigDecimal boxMarginRate,
            BigDecimal minProfitMarginRate,

            BigDecimal taxRate,

            Boolean trackStock,
            BigDecimal minStock,

            @Size(max = 20)  String isbn,
            @Size(max = 200) String author,
            @Size(max = 200) String publisher,
            @Size(max = 20)  String language,
            Integer pages,
            Integer publicationYear,

            @Size(max = 500) String imageUrl,
            Boolean active
    ) {
        // Constructor with warehouseId but without full pricing tier options
        public Request(String sku, String barcode, String name, String nameAr, String description,
                       Long categoryId, Long brandId, Long unitId, Long warehouseId, BigDecimal conversionFactor,
                       BigDecimal costPrice, BigDecimal salePrice, BigDecimal wholesalePrice, BigDecimal taxRate,
                       Boolean trackStock, BigDecimal minStock,
                       String isbn, String author, String publisher, String language,
                       Integer pages, Integer publicationYear,
                       String imageUrl, Boolean active) {
            this(sku, barcode, name, nameAr, description,
                 categoryId, brandId, unitId, warehouseId, conversionFactor,
                 costPrice, salePrice, wholesalePrice, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                 "MANUAL", BigDecimal.ZERO, "MANUAL", BigDecimal.ZERO,
                 "MANUAL", BigDecimal.ZERO, "MANUAL", BigDecimal.ZERO,
                 "MANUAL", BigDecimal.ZERO, BigDecimal.ZERO,
                 taxRate, trackStock, minStock,
                 isbn, author, publisher, language, pages, publicationYear,
                 imageUrl, active);
        }

        // Backward-compatible constructor for existing tests and callers without warehouseId
        public Request(String sku, String barcode, String name, String nameAr, String description,
                       Long categoryId, Long brandId, Long unitId, BigDecimal conversionFactor,
                       BigDecimal costPrice, BigDecimal salePrice, BigDecimal wholesalePrice, BigDecimal taxRate,
                       Boolean trackStock, BigDecimal minStock,
                       String isbn, String author, String publisher, String language,
                       Integer pages, Integer publicationYear,
                       String imageUrl, Boolean active) {
            this(sku, barcode, name, nameAr, description,
                 categoryId, brandId, unitId, null, conversionFactor,
                 costPrice, salePrice, wholesalePrice, taxRate,
                 trackStock, minStock,
                 isbn, author, publisher, language, pages, publicationYear,
                 imageUrl, active);
        }
    }
}
