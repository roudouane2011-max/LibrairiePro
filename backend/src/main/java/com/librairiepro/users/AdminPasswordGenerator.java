package com.librairiepro.users;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.nio.file.attribute.AclEntry;
import java.nio.file.attribute.AclEntryPermission;
import java.nio.file.attribute.AclEntryType;
import java.nio.file.attribute.AclFileAttributeView;
import java.nio.file.attribute.PosixFilePermission;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/**
 * Generates a strong random password for the initial admin user.
 * The password is:
 *   1. Printed to the application log (so the operator sees it immediately)
 *   2. Saved to a file under the user's home directory (with restrictive permissions)
 *
 * The file path is configurable via app.admin.password-file.
 */
@Component
public class AdminPasswordGenerator {

    private static final Logger log = LoggerFactory.getLogger(AdminPasswordGenerator.class);

    /** Excludes visually ambiguous characters (0/O, 1/l/I). */
    private static final String ALPHABET =
            "ABCDEFGHJKLMNPQRSTUVWXYZ" +   // no I, O
            "abcdefghijkmnopqrstuvwxyz" +  // no l
            "23456789" +                    // no 0, 1
            "!@#$%^&*-_=+";

    private static final int DEFAULT_LENGTH = 20;
    private static final SecureRandom RNG = new SecureRandom();

    private final Path passwordFile;

    public AdminPasswordGenerator(
            @Value("${app.admin.password-file:${user.home}/.librairiepro/admin-password.txt}")
            String passwordFile) {
        this.passwordFile = Paths.get(passwordFile);
    }

    /**
     * Generates a random password and saves it to disk.
     *
     * @return the generated password (plain text) — caller is responsible for hashing it
     */
    public String generateAndStore(String username) {
        String password = randomPassword(DEFAULT_LENGTH);

        writeToFile(username, password);
        logPassword(username, password);

        return password;
    }

    private String randomPassword(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(ALPHABET.charAt(RNG.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }

    private void writeToFile(String username, String password) {
        try {
            Path dir = passwordFile.getParent();
            if (dir != null && !Files.exists(dir)) {
                Files.createDirectories(dir);
                applyRestrictivePermissions(dir, true);
            }

            String content = """
                    =======================================================
                    LibrairiePro — Initial Administrator Credentials
                    =======================================================
                    Generated: %s

                    Username: %s
                    Password: %s

                    IMPORTANT:
                      - Change this password at first login.
                      - Delete this file once the password is changed.
                      - Do NOT share this file.
                    =======================================================
                    """.formatted(Instant.now(), username, password);

            Files.writeString(passwordFile, content, StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE,
                    StandardOpenOption.TRUNCATE_EXISTING);

            applyRestrictivePermissions(passwordFile, false);

        } catch (IOException e) {
            log.error("Failed to write admin password file to {}: {}", passwordFile, e.getMessage());
            // Do not fail startup — the password is still in the log
        }
    }

    /**
     * Restricts file permissions to the current user only (best effort).
     * - POSIX: owner read/write only (600 for file, 700 for dir)
     * - Windows ACL: owner read/write only
     */
    private void applyRestrictivePermissions(Path path, boolean isDirectory) {
        try {
            // POSIX (Linux/macOS)
            if (Files.getFileStore(path).supportsFileAttributeView("posix")) {
                Set<PosixFilePermission> perms = isDirectory
                        ? EnumSet.of(PosixFilePermission.OWNER_READ,
                                     PosixFilePermission.OWNER_WRITE,
                                     PosixFilePermission.OWNER_EXECUTE)
                        : EnumSet.of(PosixFilePermission.OWNER_READ,
                                     PosixFilePermission.OWNER_WRITE);
                Files.setPosixFilePermissions(path, perms);
                return;
            }

            // Windows ACL
            if (Files.getFileStore(path).supportsFileAttributeView("acl")) {
                AclFileAttributeView acl = Files.getFileAttributeView(path, AclFileAttributeView.class);
                if (acl != null) {
                    String owner = acl.getOwner().getName();
                    AclEntry entry = AclEntry.newBuilder()
                            .setType(AclEntryType.ALLOW)
                            .setPrincipal(acl.getOwner())
                            .setPermissions(
                                    AclEntryPermission.READ_DATA,
                                    AclEntryPermission.WRITE_DATA,
                                    AclEntryPermission.READ_ATTRIBUTES,
                                    AclEntryPermission.WRITE_ATTRIBUTES,
                                    AclEntryPermission.DELETE)
                            .build();
                    acl.setAcl(List.of(entry));
                }
            }
        } catch (Exception e) {
            log.debug("Could not tighten permissions on {}: {}", path, e.getMessage());
        }
    }

    private void logPassword(String username, String password) {
        log.warn("");
        log.warn("╔════════════════════════════════════════════════════════════════╗");
        log.warn("║  FIRST START — INITIAL ADMIN CREDENTIALS GENERATED            ║");
        log.warn("╠════════════════════════════════════════════════════════════════╣");
        log.warn("║  Username : {}                                     ", pad(username, 42) + "║");
        log.warn("║  Password : {}                     ", pad(password, 42) + "║");
        log.warn("║                                                                ║");
        log.warn("║  Saved to : {}  ", pad(shorten(passwordFile.toString(), 42), 42) + "║");
        log.warn("║                                                                ║");
        log.warn("║  ⚠  Change this password after first login.                   ║");
        log.warn("║  ⚠  Delete the file once changed.                             ║");
        log.warn("╚════════════════════════════════════════════════════════════════╝");
        log.warn("");
    }

    private static String pad(String s, int width) {
        if (s == null) s = "";
        if (s.length() >= width) return s;
        return s + " ".repeat(width - s.length());
    }

    private static String shorten(String s, int max) {
        if (s == null) return "";
        if (s.length() <= max) return s;
        return "..." + s.substring(s.length() - (max - 3));
    }
}
