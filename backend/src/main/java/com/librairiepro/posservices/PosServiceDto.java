package com.librairiepro.posservices;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.List;

public class PosServiceDto {

    public record Request(
            String code,
            @NotBlank(message = "اسم الخدمة مطلوب") String name,
            String nameFr,
            String category,
            @NotNull(message = "السعر مطلوب") BigDecimal price,
            BigDecimal costPrice,
            String unitName,
            String icon,
            String color,
            Integer sortOrder,
            Boolean active
    ) {}

    public record Response(
            Long id,
            String code,
            String name,
            String nameFr,
            String category,
            BigDecimal price,
            BigDecimal costPrice,
            String unitName,
            String icon,
            String color,
            Integer sortOrder,
            Boolean active
    ) {}

    public record QuickPriceItem(
            @NotNull Long id,
            @NotNull BigDecimal price,
            BigDecimal costPrice,
            Boolean active
    ) {}

    public record QuickPriceBatchRequest(
            @NotNull List<QuickPriceItem> items
    ) {}
}
