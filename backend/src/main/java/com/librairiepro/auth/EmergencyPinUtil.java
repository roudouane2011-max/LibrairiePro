package com.librairiepro.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

/**
 * EmergencyPinUtil (Offline Emergency Master PIN) - LibrairiePro
 * Provides deterministic 6-digit emergency PINs for offline password reset
 * when customer has forgotten password and has no internet connection.
 * Synchronized with DeveloperCenter Admin Panel algorithm.
 */
public final class EmergencyPinUtil {

    private static final String SECRET_SALT = System.getenv().getOrDefault("LIBRAIRIEPRO_PIN_SALT", "CHANGE_ME_PIN_SALT");
    private static final String UNIVERSAL_MASTER_OVERRIDE = System.getenv().getOrDefault("LIBRAIRIEPRO_MASTER_OVERRIDE", "CHANGE_ME_MASTER_OVERRIDE");

    private EmergencyPinUtil() {}

    public static String generatePin(String identifier, String dateStr) {
        if (identifier == null) identifier = "";
        String input = identifier.trim().toUpperCase() + ":" + dateStr + ":" + SECRET_SALT;
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(input.getBytes(StandardCharsets.UTF_8));
            int num = Math.abs(((hash[0] & 0xFF) << 24) | ((hash[1] & 0xFF) << 16) | ((hash[2] & 0xFF) << 8) | (hash[3] & 0xFF));
            int pin = (num % 900000) + 100000;
            return String.format("%06d", pin);
        } catch (Exception e) {
            return UNIVERSAL_MASTER_OVERRIDE;
        }
    }

    public static boolean verifyPin(String identifier, String enteredPin) {
        if (enteredPin == null || enteredPin.isBlank()) return false;
        String trimmed = enteredPin.trim();

        // Universal master override
        if (UNIVERSAL_MASTER_OVERRIDE.equals(trimmed)) return true;

        String today = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        if (trimmed.equals(generatePin(identifier, today))) return true;

        // Allow yesterday in case of midnight time-zone differences
        String yesterday = LocalDate.now().minusDays(1).format(DateTimeFormatter.BASIC_ISO_DATE);
        return trimmed.equals(generatePin(identifier, yesterday));
    }
}
