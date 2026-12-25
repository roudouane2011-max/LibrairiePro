package com.librairiepro.licensing;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.List;

@Service
@Transactional
public class LicenseService {

    private static final SecureRandom RNG = new SecureRandom();

    private final LicenseRepository licenseRepository;
    private final LicenseDeviceRepository deviceRepository;

    public LicenseService(LicenseRepository licenseRepository,
                          LicenseDeviceRepository deviceRepository) {
        this.licenseRepository = licenseRepository;
        this.deviceRepository = deviceRepository;
    }

    public LicenseDto.Response create(LicenseDto.CreateRequest req) {
        String key = generateKey();
        License lic = License.builder()
                .licenseKey(key)
                .customerName(req.customerName())
                .customerPhone(req.customerPhone())
                .customerEmail(req.customerEmail())
                .companyName(req.companyName())
                .plan(req.plan() == null ? "BASIC" : req.plan())
                .maxDevices(req.maxDevices() == null ? 1 : req.maxDevices())
                .expiresAt(req.expiresAt())
                .notes(req.notes())
                .status("ISSUED")
                .build();
        return toResponse(licenseRepository.save(lic));
    }

    public LicenseDto.ActivateResponse activate(LicenseDto.ActivateRequest req) {
        License lic = licenseRepository.findByLicenseKey(req.licenseKey().trim())
                .orElse(null);
        if (lic == null) {
            return new LicenseDto.ActivateResponse(false, "License key not found", null, null, null);
        }

        Instant now = Instant.now();
        if (lic.getExpiresAt() != null && lic.getExpiresAt().isBefore(now)) {
            lic.setStatus("EXPIRED");
            licenseRepository.save(lic);
            return new LicenseDto.ActivateResponse(false, "License expired", "EXPIRED", lic.getExpiresAt(), null);
        }
        if ("REVOKED".equals(lic.getStatus())) {
            return new LicenseDto.ActivateResponse(false, "License revoked", "REVOKED", lic.getExpiresAt(), null);
        }

        var existing = deviceRepository.findByLicenseIdAndDeviceId(lic.getId(), req.deviceId());
        if (existing.isPresent()) {
            LicenseDevice d = existing.get();
            d.setLastSeenAt(now);
            if (req.deviceName() != null) d.setDeviceName(req.deviceName());
            deviceRepository.save(d);
        } else {
            long count = deviceRepository.countByLicenseId(lic.getId());
            if (count >= lic.getMaxDevices()) {
                return new LicenseDto.ActivateResponse(false,
                        "Maximum number of devices reached (" + lic.getMaxDevices() + ")",
                        lic.getStatus(), lic.getExpiresAt(), null);
            }
            deviceRepository.save(LicenseDevice.builder()
                    .licenseId(lic.getId())
                    .deviceId(req.deviceId())
                    .deviceName(req.deviceName())
                    .build());
        }

        if (lic.getActivatedAt() == null) {
            lic.setActivatedAt(now);
            lic.setStatus("ACTIVE");
            licenseRepository.save(lic);
        }

        List<String> features = switch (lic.getPlan()) {
            case "PRO"     -> List.of("POS", "INVENTORY", "REPORTS", "MULTI_USER", "BACKUP");
            case "PREMIUM" -> List.of("POS", "INVENTORY", "REPORTS", "MULTI_USER", "BACKUP", "API", "WHOLESALE");
            default        -> List.of("POS", "INVENTORY");
        };

        return new LicenseDto.ActivateResponse(true, "License activated", lic.getStatus(),
                lic.getExpiresAt(), features);
    }

    public LicenseDto.Response revoke(Long id) {
        License lic = licenseRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("License not found: " + id));
        lic.setStatus("REVOKED");
        return toResponse(licenseRepository.save(lic));
    }

    public void delete(Long id) {
        deviceRepository.deleteAll(deviceRepository.findByLicenseId(id));
        licenseRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public Page<LicenseDto.Response> search(String q, String status, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("issuedAt").descending());
        return licenseRepository.search(
                (q == null || q.isBlank()) ? "" : q.trim(),
                (status == null || status.isBlank()) ? "" : status,
                pageable
        ).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<LicenseDto.DeviceResponse> devices(Long licenseId) {
        return deviceRepository.findByLicenseId(licenseId).stream()
                .map(d -> new LicenseDto.DeviceResponse(
                        d.getId(), d.getDeviceId(), d.getDeviceName(),
                        d.getActivatedAt(), d.getLastSeenAt()))
                .toList();
    }

    private String generateKey() {
        byte[] bytes = new byte[32];
        RNG.nextBytes(bytes);
        String b64 = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes).toUpperCase();
        return b64.length() > 40 ? b64.substring(0, 40) : b64;
    }

    private LicenseDto.Response toResponse(License l) {
        long count = deviceRepository.countByLicenseId(l.getId());
        return new LicenseDto.Response(
                l.getId(), l.getLicenseKey(),
                l.getCustomerName(), l.getCustomerPhone(), l.getCustomerEmail(), l.getCompanyName(),
                l.getPlan(), l.getMaxDevices(),
                l.getIssuedAt(), l.getExpiresAt(), l.getActivatedAt(),
                l.getStatus(), l.getNotes(), count
        );
    }
}

