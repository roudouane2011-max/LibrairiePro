package com.librairiepro.licensing.client.dto;

public record ActivationRequestDto(
        String licenseKey,
        String installationId,
        String deviceId,
        String appVersion,
        String osVersion,
        String productCode
) {}
