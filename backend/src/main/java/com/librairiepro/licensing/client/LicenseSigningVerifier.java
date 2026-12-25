package com.librairiepro.licensing.client;

import com.librairiepro.licensing.client.dto.HandshakeResponseDto;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;

/**
 * Verifies RSA-SHA256 signatures on handshake responses.
 * The public key is embedded in the client JAR (classpath:license-public.pem).
 */
@Component
public class LicenseSigningVerifier {

    private static final Logger log = LoggerFactory.getLogger(LicenseSigningVerifier.class);

    @Value("${app.license.public-key-path:license-public.pem}")
    private String publicKeyPath;

    @Value("${app.license.public-key-base64:}")
    private String publicKeyBase64;

    private PublicKey publicKey;

    @PostConstruct
    public void init() {
        try {
            byte[] keyBytes;

            if (publicKeyBase64 != null && !publicKeyBase64.isBlank()) {
                keyBytes = Base64.getDecoder().decode(publicKeyBase64.trim());
                log.info("Loading public key from application.yml");
            } else {
                ClassPathResource res = new ClassPathResource(publicKeyPath);
                try (InputStream is = res.getInputStream()) {
                    keyBytes = is.readAllBytes();
                    log.info("Loading public key from classpath:{}", publicKeyPath);
                }
            }

            // Support both raw DER and PEM-wrapped Base64
            String asString = new String(keyBytes, StandardCharsets.UTF_8);
            if (asString.contains("-----BEGIN")) {
                String cleaned = asString
                        .replace("-----BEGIN PUBLIC KEY-----", "")
                        .replace("-----END PUBLIC KEY-----", "")
                        .replaceAll("\\s", "");
                keyBytes = Base64.getDecoder().decode(cleaned);
            }

            X509EncodedKeySpec spec = new X509EncodedKeySpec(keyBytes);
            KeyFactory kf = KeyFactory.getInstance("RSA");
            this.publicKey = kf.generatePublic(spec);

            log.info("License public key loaded (RSA-{})",
                    ((java.security.interfaces.RSAPublicKey) publicKey).getModulus().bitLength());
        } catch (Exception e) {
            log.error("Failed to load public key — license signature verification will be unavailable", e);
        }
    }

    public boolean isReady() {
        return publicKey != null;
    }

    /**
     * Reconstructs the canonical payload exactly as the server does,
     * then verifies the RSA signature.
     *
     * @param resp           the handshake response
     * @param hardwareGuid   the GUID the client sent in the request
     *                       (server uses it in canonical payload but does not echo it back)
     */
    public boolean verify(HandshakeResponseDto resp, String hardwareGuid) {
        if (publicKey == null) {
            log.error("Cannot verify: public key not loaded");
            return false;
        }
        if (resp.signature() == null || resp.signature().isBlank()) {
            log.warn("Cannot verify: signature missing in response");
            return false;
        }

        try {
            String canonical = buildCanonical(resp, hardwareGuid);

            Signature sig = Signature.getInstance("SHA256withRSA");
            sig.initVerify(publicKey);
            sig.update(canonical.getBytes(StandardCharsets.UTF_8));

            byte[] sigBytes = Base64.getDecoder().decode(resp.signature());
            return sig.verify(sigBytes);
        } catch (Exception e) {
            log.error("Signature verification error", e);
            return false;
        }
    }

    /** Must match server-side {@code FeatureAccessService.handleHandshake} exactly. */
    public String buildCanonical(HandshakeResponseDto resp, String hardwareGuid) {
        StringBuilder sb = new StringBuilder("HANDSHAKE-V1");
        sb.append("\n").append("productCode=").append(nullSafe(resp.productCode()));
        sb.append("\n").append("installationId=").append(nullSafe(resp.installationId()));
        sb.append("\n").append("hardwareGuid=").append(nullSafe(hardwareGuid));
        sb.append("\n").append("licenseStatus=").append(nullSafe(resp.licenseStatus()));
        sb.append("\n").append("accountStatus=").append(nullSafe(resp.accountStatus()));
        sb.append("\n").append("expiryDate=").append(resp.expiryDate() != null ? resp.expiryDate() : "null");
        sb.append("\n").append("remoteDisabled=").append(resp.remoteDisabled());
        sb.append("\n").append("disableReason=").append(resp.disableReason() != null ? resp.disableReason() : "");
        sb.append("\n").append("features=").append(
                resp.unlockedFeatures() != null ? String.join(",", resp.unlockedFeatures()) : "");
        sb.append("\n").append("issuedAt=").append(nullSafe(resp.issuedAt()));
        sb.append("\n").append("validUntil=").append(nullSafe(resp.validUntil()));
        sb.append("\n").append("nonce=").append(nullSafe(resp.nonce()));
        return sb.toString();
    }

    private String nullSafe(String s) {
        return s != null ? s : "";
    }

    public record OfflineVerificationResult(
            boolean valid,
            String plan,
            java.time.Instant expiresAt,
            String customerRef,
            String error
    ) {}

    public OfflineVerificationResult verifyOfflineToken(
            String token,
            String expectedProduct,
            String localInstallationId,
            String localHardwareGuid) {

        if (publicKey == null) {
            return new OfflineVerificationResult(false, null, null, null, "المفتاح العام غير محمل في البرنامج.");
        }
        if (token == null || token.isBlank()) {
            return new OfflineVerificationResult(false, null, null, null, "كود التفعيل فارغ.");
        }

        String clean = token.trim();
        String[] parts = clean.split("\\.");
        if (parts.length != 3 || !"ACT1".equals(parts[0])) {
            return new OfflineVerificationResult(false, null, null, null, "صيغة كود التفعيل غير صالحة. يجب أن يبدأ بـ ACT1.");
        }

        try {
            byte[] payloadBytes = Base64.getUrlDecoder().decode(parts[1]);
            byte[] sigBytes = Base64.getUrlDecoder().decode(parts[2]);

            Signature sig = Signature.getInstance("SHA256withRSA");
            sig.initVerify(publicKey);
            sig.update(payloadBytes);

            if (!sig.verify(sigBytes)) {
                return new OfflineVerificationResult(false, null, null, null, "فشل التحقق من التوقيع الرقمي للمفتاح. قد يكون الكود معدلاً أو غير أصلي.");
            }

            String payload = new String(payloadBytes, StandardCharsets.UTF_8);
            java.util.Map<String, String> map = new java.util.HashMap<>();
            for (String line : payload.split("\\r?\\n")) {
                int eq = line.indexOf('=');
                if (eq > 0) {
                    map.put(line.substring(0, eq).trim(), line.substring(eq + 1).trim());
                }
            }

            // Verify Product Code
            String prod = map.get("productCode");
            if (expectedProduct != null && prod != null && !expectedProduct.equalsIgnoreCase(prod)) {
                return new OfflineVerificationResult(false, null, null, null,
                        String.format("هذا الكود مخصص لبرنامج (%s) ولا يتوافق مع برنامج (%s)", prod, expectedProduct));
            }

            // Verify Machine Hardware Binding
            String tokenInstId = map.get("installationId");
            String tokenGuid = map.get("hardwareGuid");
            boolean match = false;
            if (tokenInstId != null && !tokenInstId.isBlank() && localInstallationId != null && tokenInstId.equalsIgnoreCase(localInstallationId.trim())) {
                match = true;
            }
            if (tokenGuid != null && !tokenGuid.isBlank() && localHardwareGuid != null && tokenGuid.equalsIgnoreCase(localHardwareGuid.trim())) {
                match = true;
            }
            if (!match) {
                return new OfflineVerificationResult(false, null, null, null,
                        "هذا الكود مخصص لجهاز حاسوب آخر ولا يتطابق مع معرّف هذا الجهاز.");
            }

            // Check Expiry
            String expStr = map.get("expiresAt");
            java.time.Instant expiresAt = null;
            if (expStr != null && !expStr.isBlank() && !"null".equalsIgnoreCase(expStr)) {
                try {
                    expiresAt = java.time.Instant.parse(expStr);
                    if (java.time.Instant.now().isAfter(expiresAt)) {
                        return new OfflineVerificationResult(false, null, expiresAt, null, "كود التفعيل منتهي الصلاحية.");
                    }
                } catch (Exception ignored) {}
            }

            String plan = map.getOrDefault("plan", "PRO_LIFETIME");
            String customerRef = map.getOrDefault("customerRef", "Commercial Client");

            return new OfflineVerificationResult(true, plan, expiresAt, customerRef, null);
        } catch (Exception e) {
            log.error("Failed to verify offline activation token", e);
            return new OfflineVerificationResult(false, null, null, null, "خطأ أثناء قراءة الكود: " + e.getMessage());
        }
    }
}
