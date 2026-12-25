package com.librairiepro.licensing;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "licenses")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class License {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "license_key", nullable = false, unique = true, length = 64)
    private String licenseKey;

    @Column(name = "customer_name", length = 200)  private String customerName;
    @Column(name = "customer_phone", length = 30)  private String customerPhone;
    @Column(name = "customer_email", length = 100) private String customerEmail;
    @Column(name = "company_name", length = 200)   private String companyName;

    @Column(nullable = false, length = 20) private String plan;
    @Column(name = "max_devices", nullable = false) private Integer maxDevices;

    @Column(name = "issued_at", nullable = false, updatable = false) private Instant issuedAt;
    @Column(name = "expires_at") private Instant expiresAt;
    @Column(name = "activated_at") private Instant activatedAt;

    @Column(nullable = false, length = 20) private String status;
    @Column(length = 500) private String notes;

    @PrePersist
    void prePersist() {
        Instant now = Instant.now();
        if (issuedAt == null) issuedAt = now;
        if (plan == null) plan = "BASIC";
        if (maxDevices == null) maxDevices = 1;
        if (status == null) status = "ISSUED";
    }
}
