package com.librairiepro.licensing;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "license_devices")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LicenseDevice {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "license_id", nullable = false) private Long licenseId;
    @Column(name = "device_id", nullable = false, length = 64) private String deviceId;
    @Column(name = "device_name", length = 100) private String deviceName;

    @Column(name = "activated_at", nullable = false, updatable = false) private Instant activatedAt;
    @Column(name = "last_seen_at") private Instant lastSeenAt;

    @PrePersist
    void prePersist() {
        if (activatedAt == null) activatedAt = Instant.now();
    }
}
