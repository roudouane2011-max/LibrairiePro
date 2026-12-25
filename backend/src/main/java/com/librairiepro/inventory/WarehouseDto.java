package com.librairiepro.inventory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public class WarehouseDto {

    public record Response(
            Long id,
            String code,
            String name,
            String address,
            String phone,
            Boolean isDefault,
            Boolean active,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record Request(
            @Size(max = 50) String code,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 500) String address,
            @Size(max = 50) String phone,
            Boolean isDefault,
            Boolean active
    ) {}
}
