package com.librairiepro.brands;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public class BrandDto {

    public record Response(
            Long id,
            String name,
            String nameAr,
            String code,
            String description,
            String country,
            Boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record Request(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 100) String nameAr,
            @Size(max = 30)  String code,
            @Size(max = 500) String description,
            @Size(max = 50)  String country,
            Boolean active
    ) {}
}
