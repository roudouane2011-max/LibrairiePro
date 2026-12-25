package com.librairiepro.licensing.client;

import com.librairiepro.licensing.client.dto.HandshakeRequestDto;
import com.librairiepro.licensing.client.dto.HandshakeResponseDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class HandshakeService {

    private static final Logger log = LoggerFactory.getLogger(HandshakeService.class);

    private final DevCenterClient client;
    private final DeviceFingerprint fingerprint;
    private final InstallationIdStore installationStore;
    private final LicenseSigningVerifier verifier;
    private final LicenseStateService stateService;

    @Value("${app.license.product-code}")
    private String productCode;

    @Value("${app.license.app-version}")
    private String appVersion;

    public HandshakeService(DevCenterClient client,
                             DeviceFingerprint fingerprint,
                             InstallationIdStore installationStore,
                             LicenseSigningVerifier verifier,
                             LicenseStateService stateService) {
        this.client = client;
        this.fingerprint = fingerprint;
        this.installationStore = installationStore;
        this.verifier = verifier;
        this.stateService = stateService;
    }

    /** Run once at startup (async — must not fail the app if devcenter is down). */
    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        new Thread(this::performHandshake, "handshake-startup").start();
    }

    /** Run every N minutes (default 60). */
    @Scheduled(fixedDelayString = "${app.license.handshake-interval-minutes:60}000",
               initialDelayString = "${app.license.handshake-interval-minutes:60}000")
    public void onSchedule() {
        performHandshake();
    }

    public HandshakeResponseDto performHandshake() {
        try {
            HandshakeRequestDto req = new HandshakeRequestDto(
                    fingerprint.getHardwareGuid(),
                    installationStore.getInstallationId(),
                    fingerprint.getDeviceName(),
                    appVersion,
                    fingerprint.getOsVersion(),
                    Instant.now().toString(),
                    productCode
            );

            HandshakeResponseDto resp = client.handshake(req);

            boolean sigValid = verifier.verify(resp, fingerprint.getHardwareGuid());
            if (!sigValid) {
                log.error("SIGNATURE VERIFICATION FAILED — response may be tampered!");
            }

            stateService.applyHandshake(resp, sigValid);
            return resp;
        } catch (Exception e) {
            log.warn("Handshake failed: {}", e.getMessage());
            stateService.recordFailure(e.getMessage());
            return null;
        }
    }
}

