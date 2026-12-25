package com.librairiepro.licensing.client.dto;

import java.util.List;

/**
 * IMPORTANT: Date fields are String (not Instant) to preserve the exact
 * server representation for signature verification.
 */
public record HandshakeResponseDto(
        String serverStatus,
        String serverVersion,
        String accountStatus,
        String licenseStatus,
        String clientCode,
        String shopName,
        String ownerName,
        String phone,
        String activationDate,
        String expiryDate,
        long trialDaysRemaining,
        boolean remoteDisabled,
        String disableReason,
        List<String> unlockedFeatures,
        String latestReleaseVersion,
        boolean mandatoryUpdate,

        // V2 signature envelope
        String productCode,
        String installationId,
        String issuedAt,
        String validUntil,
        String nonce,
        String signatureAlgorithm,
        String signature
) {}
