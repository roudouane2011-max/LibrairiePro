package com.librairiepro.licensing;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public class LicenseDto {

    public record Response(
            Long id, String licenseKey,
            String customerName, String customerPhone, String customerEmail, String companyName,
            String plan, Integer maxDevices,
            Instant issuedAt, Instant expiresAt, Instant activatedAt,
            String status, String notes,
            long deviceCount
    ) {}

    public record CreateRequest(
            @Size(max = 200) String customerName,
            @Size(max = 30)  String customerPhone,
            @Size(max = 100) String customerEmail,
            @Size(max = 200) String companyName,
            String plan,
            Integer maxDevices,
            Instant expiresAt,
            @Size(max = 500) String notes
    ) {}

    public record ActivateRequest(
            @NotBlank String licenseKey,
            @NotBlank String deviceId,
            @Size(max = 100) String deviceName
    ) {}

    public record ActivateResponse(
            boolean success,
            String message,
            String status,
            Instant expiresAt,
            List<String> features
    ) {}

    public record DeviceResponse(
            Long id, String deviceId, String deviceName,
            Instant activatedAt, Instant lastSeenAt
    ) {}
}
