package com.librairiepro.licensing.client;

import com.librairiepro.licensing.client.dto.HandshakeResponseDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.List;

@Service
public class LicenseStateService {

    private static final Logger log = LoggerFactory.getLogger(LicenseStateService.class);

    private final LicenseStateRepository repository;
    private final InstallationIdStore installationStore;
    private final DeviceFingerprint fingerprint;

    public LicenseStateService(LicenseStateRepository repository,
                                InstallationIdStore installationStore,
                                DeviceFingerprint fingerprint) {
        this.repository = repository;
        this.installationStore = installationStore;
        this.fingerprint = fingerprint;
    }

    @Transactional(readOnly = true)
    public LicenseState get() {
        return repository.findById(1L).orElse(null);
    }

    @Transactional
    public LicenseState getOrInit() {
        LicenseState state = repository.findById(1L).orElse(null);
        if (state == null) {
            state = LicenseState.builder()
                    .id(1L)
                    .installationId(installationStore.getInstallationId())
                    .hardwareGuid(fingerprint.getHardwareGuid())
                    .signatureValid(false)
                    .build();
            repository.save(state);
        }
        return state;
    }

    @Transactional
    public void applyHandshake(HandshakeResponseDto resp, boolean signatureValid) {
        LicenseState state = getOrInit();
        state.setInstallationId(resp.installationId() != null ? resp.installationId()
                : installationStore.getInstallationId());
        state.setHardwareGuid(fingerprint.getHardwareGuid());
        state.setProductCode(resp.productCode());
        state.setEffectivePlan(resp.licenseStatus());
        state.setLicenseStatus(resp.licenseStatus());
        state.setAccountStatus(resp.accountStatus());
        state.setClientCode(resp.clientCode());
        state.setShopName(resp.shopName());
        state.setOwnerName(resp.ownerName());
        state.setPhone(resp.phone());
        state.setUnlockedFeatures(resp.unlockedFeatures() != null
                ? String.join(",", resp.unlockedFeatures()) : null);
        state.setRemoteDisabled(resp.remoteDisabled());
        state.setDisableReason(resp.disableReason());
        state.setIssuedAt(parseInstant(resp.issuedAt()));
        state.setValidUntil(parseInstant(resp.validUntil()));
        state.setExpiresAt(parseInstant(resp.expiryDate()));
        state.setNonce(resp.nonce());
        state.setSignature(resp.signature());
        state.setSignatureValid(signatureValid);
        state.setLastHandshakeAt(Instant.now());
        state.setLastHandshakeSuccess(true);
        state.setLastHandshakeError(null);
        repository.save(state);

        log.info("License state updated: plan={}, status={}, validUntil={}, sigValid={}",
                state.getEffectivePlan(), state.getLicenseStatus(),
                state.getValidUntil(), signatureValid);
    }

    @Transactional
    public void recordFailure(String error) {
        LicenseState state = getOrInit();
        state.setLastHandshakeAt(Instant.now());
        state.setLastHandshakeSuccess(false);
        state.setLastHandshakeError(truncate(error, 1000));
        repository.save(state);
    }

    /** Called after successful activation. Stores the license key. */
    @Transactional
    public void setLicenseKey(String key) {
        LicenseState state = getOrInit();
        state.setLicenseKey(key);
        repository.save(state);
    }

    @Transactional
    public void applyOfflineActivation(String plan, Instant expiresAt, String customerRef) {
        LicenseState state = getOrInit();
        state.setLicenseKey("OFFLINE-" + plan);
        state.setEffectivePlan("PRO");
        state.setLicenseStatus("ACTIVE");
        state.setAccountStatus("ACTIVE");
        if (customerRef != null && !customerRef.isBlank()) {
            state.setShopName(customerRef);
        }
        state.setSignatureValid(true);
        state.setRemoteDisabled(false);
        state.setDisableReason(null);
        state.setExpiresAt(expiresAt);
        state.setValidUntil(expiresAt != null ? expiresAt : Instant.now().plus(3650, java.time.temporal.ChronoUnit.DAYS));
        state.setLastHandshakeSuccess(true);
        state.setLastHandshakeError(null);
        state.setUnlockedFeatures("INVENTORY,POS,REPORTS,USERS,BACKUP,EXPORT,ZAKAT,SERVICES");
        repository.save(state);
        log.info("Offline license applied: plan={}, expiresAt={}, shop={}", plan, expiresAt, customerRef);
    }

    @Transactional
    public void save(LicenseState state) {
        repository.save(state);
    }

    /** True if the license is currently valid (locally, based on cache). */
    @Transactional(readOnly = true)
    public boolean isLicenseActive() {
        LicenseState state = get();
        if (state == null) return false;
        if (Boolean.TRUE.equals(state.getRemoteDisabled())) return false;
        if (!Boolean.TRUE.equals(state.getSignatureValid())) return false;
        String status = state.getLicenseStatus();
        if (status == null) return false;
        if ("PRO".equals(status) || "ACTIVE".equals(status) || "TRIAL".equals(status)) {
            // Check that we're still within the offline validity window
            if (state.getValidUntil() != null && Instant.now().isAfter(state.getValidUntil())) {
                return false;
            }
            return true;
        }
        return false;
    }

    @Transactional(readOnly = true)
    public List<String> getUnlockedFeatures() {
        LicenseState state = get();
        if (state == null || state.getUnlockedFeatures() == null) return List.of();
        return List.of(state.getUnlockedFeatures().split(","));
    }

    @Transactional(readOnly = true)
    public boolean hasFeature(String feature) {
        return getUnlockedFeatures().contains(feature);
    }

    private Instant parseInstant(String s) {
        if (s == null || s.isBlank() || "null".equals(s)) return null;
        try {
            return Instant.parse(s);
        } catch (DateTimeParseException e) {
            log.debug("Cannot parse instant: {}", s);
            return null;
        }
    }

    private String truncate(String s, int max) {
        if (s == null) return null;
        return s.length() <= max ? s : s.substring(0, max - 3) + "...";
    }

    /** Removes the local license key (returns to trial mode). */
    @Transactional
    public void deactivate() {
        LicenseState state = get();
        if (state != null) {
            state.setLicenseKey(null);
            repository.save(state);
        }
    }
}
