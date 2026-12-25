package com.librairiepro.licensing.client;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "license_state")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LicenseState {

    @Id
    @Builder.Default
    private Long id = 1L;

    @Column(name = "installation_id", nullable = false, length = 100)
    private String installationId;

    @Column(name = "hardware_guid", nullable = false, length = 200)
    private String hardwareGuid;

    @Column(name = "license_key", length = 100)
    private String licenseKey;

    @Column(name = "product_code", length = 50)
    private String productCode;

    @Column(name = "effective_plan", length = 30)
    private String effectivePlan;

    @Column(name = "license_status", length = 30)
    private String licenseStatus;

    @Column(name = "account_status", length = 30)
    private String accountStatus;

    @Column(name = "client_code", length = 50)
    private String clientCode;

    @Column(name = "shop_name", length = 200)
    private String shopName;

    @Column(name = "owner_name", length = 200)
    private String ownerName;

    @Column(length = 50)
    private String phone;

    @Column(name = "unlocked_features", columnDefinition = "TEXT")
    private String unlockedFeatures;

    @Column(name = "remote_disabled")
    private Boolean remoteDisabled;

    @Column(name = "disable_reason", length = 500)
    private String disableReason;

    @Column(name = "issued_at")
    private Instant issuedAt;

    @Column(name = "valid_until")
    private Instant validUntil;

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(length = 100)
    private String nonce;

    @Column(columnDefinition = "TEXT")
    private String signature;

    @Column(name = "signature_valid")
    private Boolean signatureValid;

    @Column(name = "last_handshake_at")
    private Instant lastHandshakeAt;

    @Column(name = "last_handshake_success")
    private Boolean lastHandshakeSuccess;

    @Column(name = "last_handshake_error", length = 1000)
    private String lastHandshakeError;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
        if (remoteDisabled == null) remoteDisabled = false;
        if (signatureValid == null) signatureValid = false;
    }

    @PreUpdate
    void preUpdate() {
        updatedAt = Instant.now();
    }
}
