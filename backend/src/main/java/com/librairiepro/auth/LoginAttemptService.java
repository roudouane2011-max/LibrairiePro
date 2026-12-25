package com.librairiepro.auth;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Duration;

/**
 * Tracks failed login attempts per username.
 *
 * <p>After {@code max-attempts} failures within the lockout window, the account is
 * temporarily locked. The lock is automatically released once the window expires.
 *
 * <p>Uses an in-memory Caffeine cache — resets on application restart.
 * For multi-instance deployments, replace with a distributed cache (Redis).
 */
@Service
public class LoginAttemptService {

    private static final Logger log = LoggerFactory.getLogger(LoginAttemptService.class);

    private final Cache<String, Integer> failures;
    private final int maxAttempts;
    private final Duration lockoutDuration;

    public LoginAttemptService(
            @Value("${app.security.login.max-attempts:5}") int maxAttempts,
            @Value("${app.security.login.lockout-duration-minutes:15}") int lockoutMinutes) {

        if (maxAttempts < 1) maxAttempts = 5;
        if (lockoutMinutes < 1) lockoutMinutes = 15;

        this.maxAttempts = maxAttempts;
        this.lockoutDuration = Duration.ofMinutes(lockoutMinutes);

        this.failures = Caffeine.newBuilder()
                .expireAfterWrite(lockoutDuration)
                .maximumSize(10_000)
                .build();

        log.info("LoginAttemptService: max {} attempts per user, lockout duration {} min",
                maxAttempts, lockoutMinutes);
    }

    /** Returns true if the account is currently locked. */
    public boolean isLocked(String username) {
        Integer count = failures.getIfPresent(normalize(username));
        return count != null && count >= maxAttempts;
    }

    /** Returns the number of failed attempts recorded in the current window. */
    public int getAttemptCount(String username) {
        Integer count = failures.getIfPresent(normalize(username));
        return count == null ? 0 : count;
    }

    /** Returns approximate seconds remaining until the lock expires. */
    public long getRemainingLockoutSeconds(String username) {
        var policy = failures.policy().expireAfterWrite();
        if (policy.isPresent()) {
            var ageOpt = policy.get().ageOf(normalize(username));
            if (ageOpt.isPresent()) {
                return Math.max(1, lockoutDuration.minus(ageOpt.get()).toSeconds());
            }
        }
        return lockoutDuration.toSeconds();
    }

    /** Registers a failed login attempt. */
    public void recordFailure(String username) {
        String key = normalize(username);
        failures.asMap().merge(key, 1, Integer::sum);
        Integer newCount = failures.getIfPresent(key);
        if (newCount != null && newCount >= maxAttempts) {
            log.warn("Account '{}' locked after {} failed attempts", username, newCount);
        }
    }

    /** Clears the failure counter (called on successful login). */
    public void recordSuccess(String username) {
        failures.invalidate(normalize(username));
    }

    public int getMaxAttempts() {
        return maxAttempts;
    }

    private String normalize(String username) {
        return username == null ? "anonymous" : username.trim().toLowerCase();
    }
}
