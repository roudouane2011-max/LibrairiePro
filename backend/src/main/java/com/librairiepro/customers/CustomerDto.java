package com.librairiepro.customers;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

public class CustomerDto {

    public record Response(
            Long id, String code, String name, String nameAr,
            String phone, String email, String address, String city,
            String nif, String rc, String notes,
            BigDecimal creditLimit, BigDecimal currentDebt,
            String customerType, Boolean active,
            Instant createdAt, Instant updatedAt
    ) {}

    public record Request(
            @Size(max = 30)  String code,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 200) String nameAr,
            @Size(max = 30)  String phone,
            @Size(max = 100) String email,
            @Size(max = 500) String address,
            @Size(max = 100) String city,
            @Size(max = 30)  String nif,
            @Size(max = 30)  String rc,
            @Size(max = 1000) String notes,
            BigDecimal creditLimit,
            String customerType,
            Boolean active
    ) {}
}
