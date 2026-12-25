package com.librairiepro.licensing.client;

import com.librairiepro.licensing.client.dto.ActivationRequestDto;
import com.librairiepro.licensing.client.dto.HandshakeRequestDto;
import com.librairiepro.licensing.client.dto.HandshakeResponseDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.Map;

/**
 * HTTP client for talking to DeveloperCenter license server.
 */
@Component
public class DevCenterClient {

    private static final Logger log = LoggerFactory.getLogger(DevCenterClient.class);

    private final RestClient restClient;

    public DevCenterClient(
            @Value("${app.license.devcenter-url}") String baseUrl,
            @Value("${app.license.http-timeout-seconds:10}") long timeoutSeconds) {
        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(new org.springframework.http.client.SimpleClientHttpRequestFactory() {{
                    setConnectTimeout((int) Duration.ofSeconds(timeoutSeconds).toMillis());
                    setReadTimeout((int) Duration.ofSeconds(timeoutSeconds).toMillis());
                }})
                .build();
        log.info("DevCenterClient initialized with base URL: {}", baseUrl);
    }

    /**
     * Calls POST /api/v1/licensing/handshake
     */
    @SuppressWarnings("unchecked")
    public HandshakeResponseDto handshake(HandshakeRequestDto req) {
        try {
            Map<String, Object> raw = restClient.post()
                    .uri("/api/v1/licensing/handshake")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(req)
                    .retrieve()
                    .body(Map.class);

            if (raw == null) throw new RuntimeException("Empty handshake response");

            Object data = raw.get("data");
            if (!(data instanceof Map)) throw new RuntimeException("Missing 'data' in response");

            return convertHandshake((Map<String, Object>) data);
        } catch (Exception e) {
            log.warn("Handshake failed: {}", e.getMessage());
            throw new RuntimeException("Handshake failed: " + e.getMessage(), e);
        }
    }

    /**
     * Calls POST /api/v1/licensing/activate
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> activate(ActivationRequestDto req) {
        try {
            Map<String, Object> raw = restClient.post()
                    .uri("/api/v1/licensing/activate")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(req)
                    .retrieve()
                    .onStatus(HttpStatusCode::isError, (request, response) -> {
                        throw new RuntimeException("Activation HTTP " + response.getStatusCode());
                    })
                    .body(Map.class);

            if (raw == null) throw new RuntimeException("Empty activation response");
            Object data = raw.get("data");
            if (data instanceof Map) return (Map<String, Object>) data;
            return raw;
        } catch (Exception e) {
            log.warn("Activation failed: {}", e.getMessage());
            throw new RuntimeException(e.getMessage(), e);
        }
    }

    private HandshakeResponseDto convertHandshake(Map<String, Object> d) {
        return new HandshakeResponseDto(
                str(d.get("serverStatus")),
                str(d.get("serverVersion")),
                str(d.get("accountStatus")),
                str(d.get("licenseStatus")),
                str(d.get("clientCode")),
                str(d.get("shopName")),
                str(d.get("ownerName")),
                str(d.get("phone")),
                str(d.get("activationDate")),
                str(d.get("expiryDate")),
                numLong(d.get("trialDaysRemaining")),
                boolVal(d.get("remoteDisabled")),
                str(d.get("disableReason")),
                listStr(d.get("unlockedFeatures")),
                str(d.get("latestReleaseVersion")),
                boolVal(d.get("mandatoryUpdate")),
                str(d.get("productCode")),
                str(d.get("installationId")),
                str(d.get("issuedAt")),
                str(d.get("validUntil")),
                str(d.get("nonce")),
                str(d.get("signatureAlgorithm")),
                str(d.get("signature"))
        );
    }

    private String str(Object o) { return o == null ? null : o.toString(); }
    private long numLong(Object o) {
        if (o == null) return 0;
        if (o instanceof Number n) return n.longValue();
        try { return Long.parseLong(o.toString()); } catch (Exception e) { return 0; }
    }
    private boolean boolVal(Object o) {
        if (o == null) return false;
        if (o instanceof Boolean b) return b;
        return Boolean.parseBoolean(o.toString());
    }
    @SuppressWarnings("unchecked")
    private java.util.List<String> listStr(Object o) {
        if (o instanceof java.util.List<?> list) {
            return list.stream().map(Object::toString).toList();
        }
        return java.util.List.of();
    }
}
