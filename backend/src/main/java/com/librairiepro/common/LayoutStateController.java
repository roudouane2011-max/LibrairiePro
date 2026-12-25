package com.librairiepro.common;

import com.librairiepro.auth.UserPrincipal;
import com.librairiepro.registers.CommercialRegister;
import com.librairiepro.registers.CommercialRegisterRepository;
import com.librairiepro.licensing.client.LicenseState;
import com.librairiepro.licensing.client.LicenseStateService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Aggregates layout state (active register + license) into a single call,
 * replacing 3 separate HTTP round-trips on every page.
 *
 * <p>Navigation menu is fetched separately via {@code /api/menu/my} because
 * it depends on role-based filtering that is already cached server-side.
 */
@RestController
@RequestMapping("/api/layout")
public class LayoutStateController {

    private static final Logger log = LoggerFactory.getLogger(LayoutStateController.class);

    private final CommercialRegisterRepository registerRepository;
    private final LicenseStateService licenseStateService;

    public LayoutStateController(CommercialRegisterRepository registerRepository,
                                 LicenseStateService licenseStateService) {
        this.registerRepository = registerRepository;
        this.licenseStateService = licenseStateService;
    }

    @GetMapping("/state")
    public ResponseEntity<Map<String, Object>> getState(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }

        Map<String, Object> body = new HashMap<>();
        body.put("menu", List.of());   // fetched separately by the frontend

        // ─── Active commercial register ───
        try {
            CommercialRegister activeReg = registerRepository.findFirstByDefaultRegisterTrue()
                    .orElseGet(() -> registerRepository.findAll().stream()
                            .filter(r -> Boolean.TRUE.equals(r.getActive()))
                            .findFirst().orElse(null));
            if (activeReg != null) {
                Map<String, Object> reg = new HashMap<>();
                reg.put("id", activeReg.getId());
                reg.put("code", activeReg.getCode());
                reg.put("tradeName", activeReg.getTradeName());
                reg.put("invoicePrefix", activeReg.getInvoicePrefix());
                reg.put("isDefault", activeReg.getDefaultRegister());
                body.put("activeRegister", reg);
            } else {
                body.put("activeRegister", null);
            }
        } catch (Exception e) {
            log.debug("activeRegister fetch failed: {}", e.getMessage());
            body.put("activeRegister", null);
        }

        // ─── License state ───
        try {
            LicenseState s = licenseStateService.get();
            if (s == null) {
                body.put("license", Map.of("status", "UNKNOWN"));
            } else {
                Map<String, Object> lic = new HashMap<>();
                lic.put("status", "OK");
                lic.put("remoteDisabled", s.getRemoteDisabled());
                lic.put("disableReason", s.getDisableReason());
                lic.put("signatureValid", s.getSignatureValid());
                lic.put("expiresAt", s.getExpiresAt());
                lic.put("lastHandshakeAt", s.getLastHandshakeAt());
                // plan is not a direct field — inferred by the frontend from other hints
                lic.put("plan", "PRO");
                body.put("license", lic);
            }
        } catch (Exception e) {
            log.debug("license fetch failed: {}", e.getMessage());
            body.put("license", Map.of("status", "UNKNOWN"));
        }

        return ResponseEntity.ok(body);
    }
}
