package com.librairiepro.licensing.client;

import com.librairiepro.licensing.client.dto.ActivationRequestDto;
import com.librairiepro.licensing.client.dto.HandshakeResponseDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Client-side license endpoints: status, handshake, activation.
 * Distinct from {@code com.librairiepro.licensing.LicenseController}
 * which is the seller-facing license manager for DeveloperCenter keys.
 */
@RestController
@RequestMapping("/api/license")
public class LicenseClientController {

    private final LicenseStateService stateService;
    private final HandshakeService handshakeService;
    private final DevCenterClient client;
    private final DeviceFingerprint fingerprint;
    private final InstallationIdStore installationStore;
    private final LicenseSigningVerifier verifier;

    public LicenseClientController(LicenseStateService stateService,
                                    HandshakeService handshakeService,
                                    DevCenterClient client,
                                    DeviceFingerprint fingerprint,
                                    InstallationIdStore installationStore,
                                    LicenseSigningVerifier verifier) {
        this.stateService = stateService;
        this.handshakeService = handshakeService;
        this.client = client;
        this.fingerprint = fingerprint;
        this.installationStore = installationStore;
        this.verifier = verifier;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        LicenseState s = stateService.get();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("installationId", installationStore.getInstallationId());
        m.put("hardwareGuid", fingerprint.getHardwareGuid());
        m.put("activated", s != null && s.getLicenseKey() != null);
        m.put("licenseActive", stateService.isLicenseActive());
        if (s != null) {
            m.put("effectivePlan", s.getEffectivePlan());
            m.put("licenseStatus", s.getLicenseStatus());
            m.put("accountStatus", s.getAccountStatus());
            m.put("shopName", s.getShopName());
            m.put("ownerName", s.getOwnerName());
            m.put("remoteDisabled", s.getRemoteDisabled());
            m.put("disableReason", s.getDisableReason());
            m.put("expiresAt", s.getExpiresAt());
            m.put("validUntil", s.getValidUntil());
            m.put("signatureValid", s.getSignatureValid());
            m.put("lastHandshakeAt", s.getLastHandshakeAt());
            m.put("lastHandshakeSuccess", s.getLastHandshakeSuccess());
            m.put("lastHandshakeError", s.getLastHandshakeError());
            m.put("unlockedFeatures", stateService.getUnlockedFeatures());

            // Computed fields for UI
            Instant now = Instant.now();
            if (s.getExpiresAt() != null) {
                long d = java.time.Duration.between(now, s.getExpiresAt()).toDays();
                m.put("daysToExpiry", d);
            }
            if (s.getValidUntil() != null) {
                long d = java.time.Duration.between(now, s.getValidUntil()).toDays();
                m.put("daysOfflineRemaining", d);
            }
            if (s.getExpiresAt() != null && s.getExpiresAt().isBefore(now)) {
                m.put("expired", true);
            }
            if (s.getValidUntil() != null && s.getValidUntil().isBefore(now)) {
                m.put("offlineGraceExpired", true);
            }
        }
        return m;
    }

    @PostMapping("/handshake")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> triggerHandshake() {
        HandshakeResponseDto resp = handshakeService.performHandshake();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("success", resp != null);
        m.put("licenseActive", stateService.isLicenseActive());
        if (resp != null) {
            m.put("licenseStatus", resp.licenseStatus());
            m.put("signatureValid", stateService.get() != null ? stateService.get().getSignatureValid() : false);
        }
        return m;
    }

    @PostMapping("/activate")
    public ResponseEntity<Map<String, Object>> activate(@RequestBody @Valid ActivateRequest req) {
        try {
            ActivationRequestDto dto = new ActivationRequestDto(
                    req.licenseKey().trim(),
                    installationStore.getInstallationId(),
                    fingerprint.getHardwareGuid(),
                    "1.0.0",
                    fingerprint.getOsVersion(),
                    "LIBRAIRIE_PRO"
            );
            Map<String, Object> data = client.activate(dto);
            stateService.setLicenseKey(req.licenseKey().trim());

            handshakeService.performHandshake();

            Map<String, Object> m = new LinkedHashMap<>();
            m.put("success", true);
            m.put("message", "License activated");
            m.put("activationResult", data);
            m.put("licenseActive", stateService.isLicenseActive());
            return ResponseEntity.ok(m);
        } catch (Exception e) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("success", false);
            m.put("message", e.getMessage());
            m.put("timestamp", Instant.now().toString());
            return ResponseEntity.badRequest().body(m);
        }
    }

    public record ActivateRequest(@NotBlank String licenseKey) {}

    public record ActivateOfflineRequest(@NotBlank String activationCode) {}

    @PostMapping("/activate-offline")
    public ResponseEntity<Map<String, Object>> activateOffline(@RequestBody @Valid ActivateOfflineRequest req) {
        String token = req.activationCode().trim();
        LicenseSigningVerifier.OfflineVerificationResult res = verifier.verifyOfflineToken(
                token,
                "LIBRAIRIE_PRO",
                installationStore.getInstallationId(),
                fingerprint.getHardwareGuid()
        );

        if (!res.valid()) {
            Map<String, Object> err = new LinkedHashMap<>();
            err.put("success", false);
            err.put("message", res.error() != null ? res.error() : "كود التفعيل غير صالح.");
            return ResponseEntity.badRequest().body(err);
        }

        // Apply offline activation to local persistent state
        stateService.applyOfflineActivation(res.plan(), res.expiresAt(), res.customerRef());

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("success", true);
        m.put("message", "تم تفعيل الترخيص بدون إنترنت بنجاح!");
        m.put("plan", res.plan());
        m.put("expiresAt", res.expiresAt());
        m.put("licenseActive", stateService.isLicenseActive());
        return ResponseEntity.ok(m);
    }

    @PostMapping("/deactivate")
    @PreAuthorize("hasRole('ADMIN')")
    public Map<String, Object> deactivate() {
        stateService.deactivate();
        handshakeService.performHandshake();
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("success", true);
        m.put("message", "License deactivated locally");
        return m;
    }
}

