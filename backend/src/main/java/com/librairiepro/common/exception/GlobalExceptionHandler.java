package com.librairiepro.common.exception;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Centralized exception handler.
 *
 * <p>Rules:
 * <ul>
 *   <li>Client-facing message is ALWAYS generic — never leaks internal details.</li>
 *   <li>Full details (stack trace, cause) are logged server-side with a short error ID.</li>
 *   <li>Client receives the errorId so support can trace the exact failure.</li>
 * </ul>
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // ═══════════════════════════════════════════════════════════════
    //  4xx — Client errors (safe to describe)
    // ═══════════════════════════════════════════════════════════════

    /** Validation errors from @Valid — safe to show field names and messages. */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(
            MethodArgumentNotValidException e, HttpServletRequest request) {

        String details = e.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + safeMessage(fe))
                .collect(Collectors.joining("; "));

        log.info("Validation error on {}: {}", request.getRequestURI(), details);

        return buildResponse(HttpStatus.BAD_REQUEST, "Validation failed", details, request, null);
    }

    /** Missing query / form parameter — safe to describe which one. */
    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<Map<String, Object>> handleMissingParam(
            MissingServletRequestParameterException e, HttpServletRequest request) {

        log.info("Missing parameter on {}: {}", request.getRequestURI(), e.getParameterName());
        return buildResponse(HttpStatus.BAD_REQUEST,
                "Missing required parameter: " + e.getParameterName(), null, request, null);
    }

    /** Type mismatch (e.g. "abc" in a Long path variable). */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, Object>> handleTypeMismatch(
            MethodArgumentTypeMismatchException e, HttpServletRequest request) {

        log.info("Type mismatch on {}: parameter '{}' should be {}",
                request.getRequestURI(), e.getName(), e.getRequiredType() != null ? e.getRequiredType().getSimpleName() : "?");
        return buildResponse(HttpStatus.BAD_REQUEST,
                "Invalid value for parameter: " + e.getName(), null, request, null);
    }

    /** Business rule violation (e.g. insufficient stock, closed period). */
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalState(
            IllegalStateException e, HttpServletRequest request) {

        // Business messages ARE safe to expose — they are written by us, not the framework.
        log.info("Business rule violation on {}: {}", request.getRequestURI(), e.getMessage());
        return buildResponse(HttpStatus.CONFLICT, "Operation not allowed", e.getMessage(), request, null);
    }

    /** Invalid argument from client (e.g. wrong entity id). */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalArgument(
            IllegalArgumentException e, HttpServletRequest request) {

        log.info("Invalid argument on {}: {}", request.getRequestURI(), e.getMessage());
        return buildResponse(HttpStatus.BAD_REQUEST, "Invalid request", e.getMessage(), request, null);
    }

    /** Bad login credentials — never reveal whether username or password was wrong. */
    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<Map<String, Object>> handleBadCredentials(
            BadCredentialsException e, HttpServletRequest request) {

        log.warn("Failed login attempt from IP {} on {}", clientIp(request), request.getRequestURI());
        return buildResponse(HttpStatus.UNAUTHORIZED, "Invalid username or password", null, request, null);
    }

    /** Other authentication failures — generic message. */
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<Map<String, Object>> handleAuth(
            AuthenticationException e, HttpServletRequest request) {

        log.warn("Authentication failure on {}: {}", request.getRequestURI(), e.getClass().getSimpleName());
        return buildResponse(HttpStatus.UNAUTHORIZED, "Authentication required", null, request, null);
    }

    /** Access denied — user lacks role/permission. */
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, Object>> handleAccessDenied(
            AccessDeniedException e, HttpServletRequest request) {

        log.warn("Access denied on {} — user does not have required role", request.getRequestURI());
        return buildResponse(HttpStatus.FORBIDDEN, "Access denied", null, request, null);
    }

    /** Account temporarily locked due to failed login attempts → 429. */
    @ExceptionHandler(AccountLockedException.class)
    public ResponseEntity<Map<String, Object>> handleAccountLocked(
            AccountLockedException e, HttpServletRequest request) {

        log.warn("Account locked — {} seconds remaining on {}", e.getRemainingSeconds(), request.getRequestURI());

        Map<String, Object> body = new HashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", 429);
        body.put("error", "Too Many Requests");
        body.put("message", e.getMessage());
        body.put("retryAfterSeconds", e.getRemainingSeconds());
        body.put("path", request.getRequestURI());

        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header("Retry-After", String.valueOf(e.getRemainingSeconds()))
                .body(body);
    }
    // ═══════════════════════════════════════════════════════════════
    //  5xx — Server errors (generic message + errorId)
    // ═══════════════════════════════════════════════════════════════

    /** DB integrity violations — never leak constraint names or SQL. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleDataIntegrity(
            DataIntegrityViolationException e, HttpServletRequest request) {

        String errorId = newErrorId();
        log.error("[{}] Data integrity violation on {}: {}", errorId, request.getRequestURI(), e.getMessage(), e);

        // Try to derive a user-friendly hint without leaking DB internals
        String hint = "The operation conflicts with existing data. " +
                      "This usually means a duplicate value (SKU, barcode, code).";
        return buildResponse(HttpStatus.CONFLICT, "Data conflict", hint, request, errorId);
    }

    /**
     * Missing static resource or 404 route.
     * Must come BEFORE the catch-all, otherwise it becomes a 500.
     */
    @ExceptionHandler({NoResourceFoundException.class, NoHandlerFoundException.class})
    public ResponseEntity<Map<String, Object>> handleNotFound(
            Exception e, HttpServletRequest request) {
        // Return an actual 404 with no body — this is what the browser expects for missing
        // CSS/JS/images. Do NOT log as ERROR (it's normal browser noise).
        log.debug("Resource not found: {} {}",
                request.getMethod(), request.getRequestURI());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
    }
    /** Catch-all — the client sees only a generic message + errorId. */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleGeneric(
            Exception e, HttpServletRequest request) {

        String errorId = newErrorId();
        log.error("[{}] Unhandled exception on {} {}",
                errorId, request.getMethod(), request.getRequestURI(), e);

        return buildResponse(HttpStatus.INTERNAL_SERVER_ERROR,
                "An unexpected error occurred. Please contact support.",
                "Reference ID: " + errorId, request, errorId);
    }

    // ═══════════════════════════════════════════════════════════════
    //  Helpers
    // ═══════════════════════════════════════════════════════════════

    private ResponseEntity<Map<String, Object>> buildResponse(
            HttpStatus status,
            String message,
            String details,
            HttpServletRequest request,
            String errorId) {

        Map<String, Object> body = new HashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", status.value());
        body.put("error", status.getReasonPhrase());
        body.put("message", message);
        if (details != null && !details.isBlank()) {
            body.put("details", details);
        }
        if (errorId != null) {
            body.put("errorId", errorId);
        }
        body.put("path", request.getRequestURI());

        return ResponseEntity.status(status).body(body);
    }

    private static String safeMessage(FieldError fe) {
        String m = fe.getDefaultMessage();
        return (m == null || m.isBlank()) ? "invalid value" : m;
    }

    private static String newErrorId() {
        return UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    private static String clientIp(HttpServletRequest request) {
        String xf = request.getHeader("X-Forwarded-For");
        if (xf != null && !xf.isBlank()) return xf.split(",")[0].trim();
        return request.getRemoteAddr();
    }
}


