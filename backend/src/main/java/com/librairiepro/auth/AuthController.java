package com.librairiepro.auth;

import com.librairiepro.audit.AuditService;
import com.librairiepro.common.exception.AccountLockedException;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final long expirationMs;
    private final AuditService auditService;
    private final LoginAttemptService loginAttempts;

    public AuthController(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            @Value("${app.jwt.expiration-ms}") long expirationMs,
            AuditService auditService,
            LoginAttemptService loginAttempts) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.expirationMs = expirationMs;
        this.auditService = auditService;
        this.loginAttempts = loginAttempts;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        final String username = request.username();

        // ─── 1. Check lockout BEFORE touching DB ───
        if (loginAttempts.isLocked(username)) {
            long remaining = loginAttempts.getRemainingLockoutSeconds(username);
            log.warn("Login blocked for locked account '{}' — {} s remaining", username, remaining);
            throw new AccountLockedException(remaining);
        }

        try {
            var auth = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(username, request.password())
            );

            UserPrincipal principal = (UserPrincipal) auth.getPrincipal();

            // ─── 2. Success → clear failures ───
            loginAttempts.recordSuccess(username);

            Map<String, Object> claims = new HashMap<>();
            claims.put("roles", principal.getRoleNames());
            claims.put("permissions", principal.getPermissionNames());
            if (principal.getUser().getFullName() != null) {
                claims.put("fullName", principal.getUser().getFullName());
            }

            String token = jwtService.generateToken(principal.getUsername(), claims);

            auditService.log("LOGIN", "Auth", principal.getUser().getId(),
                    "User logged in: " + principal.getUsername());

            log.info("Login success: {} ({} role(s))", username, principal.getRoleNames().size());

            return ResponseEntity.ok(AuthResponse.of(token, expirationMs, principal));

        } catch (BadCredentialsException e) {
            // ─── 3. Failure → record + rethrow (handled globally as 401) ───
            loginAttempts.recordFailure(username);
            int attempts = loginAttempts.getAttemptCount(username);
            int max = loginAttempts.getMaxAttempts();
            log.warn("Login failed for '{}' ({}/{})", username, attempts, max);
            throw e;
        }
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> me(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }
        Map<String, Object> body = new HashMap<>();
        body.put("username", principal.getUsername());
        body.put("fullName", principal.getUser().getFullName());
        body.put("email", principal.getUser().getEmail());
        body.put("roles", principal.getRoleNames());
        body.put("permissions", principal.getPermissionNames());
        body.put("mustChangePassword", Boolean.TRUE.equals(principal.getUser().getMustChangePassword()));
        return ResponseEntity.ok(body);
    }
}
