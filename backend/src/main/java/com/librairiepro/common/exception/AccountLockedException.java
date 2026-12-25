package com.librairiepro.common.exception;

/**
 * Thrown when a user account is temporarily locked due to too many failed login attempts.
 * Results in HTTP 429 Too Many Requests.
 */
public class AccountLockedException extends RuntimeException {

    private final long remainingSeconds;

    public AccountLockedException(long remainingSeconds) {
        super("Account temporarily locked due to too many failed login attempts. " +
              "Try again in " + remainingSeconds + " seconds.");
        this.remainingSeconds = remainingSeconds;
    }

    public long getRemainingSeconds() {
        return remainingSeconds;
    }
}
