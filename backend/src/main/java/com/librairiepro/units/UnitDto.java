package com.librairiepro.units;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public class UnitDto {

    public record Response(
            Long id,
            String name,
            String nameAr,
            String code,
            String symbol,
            UnitType type,
            Boolean allowDecimals,
            Integer sortOrder,
            Boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record Request(
            @NotBlank @Size(max = 50) String name,
            @Size(max = 50) String nameAr,
            @NotBlank @Size(max = 20) String code,
            @Size(max = 10) String symbol,
            @NotNull UnitType type,
            Boolean allowDecimals,
            Integer sortOrder,
            Boolean active
    ) {}
}
