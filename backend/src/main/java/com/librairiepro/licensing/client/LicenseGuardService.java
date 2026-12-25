package com.librairiepro.licensing.client;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

/**
 * Checks license health periodically and logs warnings.
 * Actual user-facing banners are driven by the frontend reading /api/license/status.
 */
@Service
public class LicenseGuardService {

    private static final Logger log = LoggerFactory.getLogger(LicenseGuardService.class);

    private final LicenseStateService stateService;

    public LicenseGuardService(LicenseStateService stateService) {
        this.stateService = stateService;
    }

    /** Every 15 minutes, check license health. */
    @Scheduled(fixedDelayString = "900000", initialDelayString = "60000")
    public void check() {
        LicenseState state = stateService.get();
        if (state == null) {
            log.warn("[LICENSE] No state yet — waiting for first handshake");
            return;
        }

        if (Boolean.TRUE.equals(state.getRemoteDisabled())) {
            log.error("[LICENSE] REMOTE DISABLED: {}", state.getDisableReason());
            return;
        }

        // Only alarm when we actually have a state that came from a successful handshake.
        // A null state or a state from a failed network call must NOT be treated as tampering.
        if (state.getLastHandshakeAt() != null && Boolean.FALSE.equals(state.getSignatureValid())) {
            log.error("[LICENSE] Signature invalid — possible tampering! (last successful handshake: {})",
                    state.getLastHandshakeAt());
        }

        Instant now = Instant.now();

        if (state.getExpiresAt() != null) {
            long daysToExpiry = Duration.between(now, state.getExpiresAt()).toDays();
            if (daysToExpiry < 0) {
                log.error("[LICENSE] EXPIRED {} days ago", -daysToExpiry);
            } else if (daysToExpiry <= 7) {
                log.warn("[LICENSE] Expires in {} days", daysToExpiry);
            } else if (daysToExpiry <= 30) {
                log.info("[LICENSE] Expires in {} days", daysToExpiry);
            }
        }

        if (state.getValidUntil() != null) {
            long daysOffline = Duration.between(now, state.getValidUntil()).toDays();
            if (daysOffline < 0) {
                log.error("[LICENSE] Offline grace EXPIRED — needs internet to refresh");
            } else if (daysOffline <= 15) {
                log.warn("[LICENSE] Offline grace expires in {} days", daysOffline);
            }
        }

        if (state.getLastHandshakeAt() != null) {
            long hoursSince = Duration.between(state.getLastHandshakeAt(), now).toHours();
            if (hoursSince > 48) {
                log.warn("[LICENSE] No successful handshake in {} hours", hoursSince);
            }
        }
    }
}

