package com.librairiepro.auth;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.WeakKeyException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;
import java.util.Set;

/**
 * JWT service with strict secret validation.
 *
 * <p>Fails fast at startup if:
 * <ul>
 *   <li>JWT_SECRET is missing or blank</li>
 *   <li>JWT_SECRET is shorter than 32 bytes (HS256 minimum)</li>
 *   <li>JWT_SECRET is a known placeholder value</li>
 *   <li>expiration-ms is not positive</li>
 * </ul>
 */
@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);

    /** HS256 requires at least 256 bits (32 bytes). */
    private static final int MIN_SECRET_BYTES = 32;

    /** Known placeholder patterns that must never be used in production. */
    private static final Set<String> FORBIDDEN_SUBSTRINGS = Set.of(
            "change-me",
            "changeme",
            "dev-only",
            "please-use-a-long-random",
            "your-secret-here",
            "replace-me"
    );

    private final SecretKey key;
    private final long expirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.expiration-ms}") long expirationMs) {

        validateSecret(secret);

        byte[] bytes = secret.getBytes(StandardCharsets.UTF_8);

        try {
            this.key = Keys.hmacShaKeyFor(bytes);
        } catch (WeakKeyException e) {
            throw new IllegalStateException(
                    "JWT_SECRET is cryptographically too weak: " + e.getMessage(), e);
        }

        if (expirationMs <= 0) {
            throw new IllegalStateException(
                    "app.jwt.expiration-ms must be positive, got: " + expirationMs);
        }
        this.expirationMs = expirationMs;

        log.info("JwtService initialized (secret: {} bytes / {} bits, expiration: {} ms ≈ {} h)",
                bytes.length,
                bytes.length * 8,
                expirationMs,
                expirationMs / 1000 / 3600);
    }

    private static void validateSecret(String secret) {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException(
                    "JWT_SECRET is not configured.\n" +
                    "  → Set the JWT_SECRET environment variable to a random string of at least 32 characters.\n" +
                    "  → Generate one with:  openssl rand -base64 48\n" +
                    "  → Or run:             .\\scripts\\generate-env.ps1");
        }

        String lower = secret.toLowerCase();
        for (String forbidden : FORBIDDEN_SUBSTRINGS) {
            if (lower.contains(forbidden)) {
                throw new IllegalStateException(
                        "JWT_SECRET contains a known placeholder value ('" + forbidden + "').\n" +
                        "  → This is insecure and must not be used.\n" +
                        "  → Run:  .\\scripts\\generate-env.ps1");
            }
        }

        int length = secret.getBytes(StandardCharsets.UTF_8).length;
        if (length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "JWT_SECRET is too short: " + length + " bytes (" + (length * 8) + " bits).\n" +
                    "  → HS256 requires at least " + MIN_SECRET_BYTES + " bytes (" +
                    (MIN_SECRET_BYTES * 8) + " bits).\n" +
                    "  → Generate a stronger secret with:  openssl rand -base64 48");
        }
    }

    public String generateToken(String username, Map<String, Object> extraClaims) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .claims(extraClaims)
                .subject(username)
                .issuedAt(now)
                .expiration(expiry)
                .signWith(key)
                .compact();
    }

    public String extractUsername(String token) {
        return parseClaims(token).getSubject();
    }

    public boolean isTokenValid(String token, String expectedUsername) {
        try {
            Claims claims = parseClaims(token);
            return claims.getSubject().equals(expectedUsername)
                    && claims.getExpiration().after(new Date());
        } catch (Exception e) {
            log.debug("JWT validation failed: {}", e.getMessage());
            return false;
        }
    }

    public long getExpirationMs() {
        return expirationMs;
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
