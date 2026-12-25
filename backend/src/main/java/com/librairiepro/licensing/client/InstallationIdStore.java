package com.librairiepro.licensing.client;

import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;

/**
 * Persists a stable installation UUID in the user's home directory.
 * This UUID identifies "this LibrairiePro installation" across restarts.
 */
@Component
public class InstallationIdStore {

    private static final Logger log = LoggerFactory.getLogger(InstallationIdStore.class);

    private static Path resolveDir() {
        String progData = System.getenv("ProgramData");
        if (progData != null && !progData.isBlank()) {
            return Paths.get(progData, "LibrairiePro");
        }
        return Paths.get(System.getProperty("user.home"), ".librairiepro");
    }

    private Path resolvedFilePath;
    private String installationId;

    @PostConstruct
    public void init() {
        try {
            Path dir = resolveDir();
            try {
                Files.createDirectories(dir);
            } catch (Exception ignored) {
                dir = Paths.get(System.getProperty("user.home"), ".librairiepro");
                Files.createDirectories(dir);
            }

            this.resolvedFilePath = dir.resolve("installation.id");

            if (Files.exists(resolvedFilePath)) {
                String existing = Files.readString(resolvedFilePath).trim();
                if (!existing.isBlank()) {
                    this.installationId = existing;
                    log.info("Loaded existing installation ID: {}", mask(existing));
                    return;
                }
            }

            // Check if user.home had an existing one and migrate it
            Path legacy = Paths.get(System.getProperty("user.home"), ".librairiepro", "installation.id");
            if (!legacy.equals(resolvedFilePath) && Files.exists(legacy)) {
                String existing = Files.readString(legacy).trim();
                if (!existing.isBlank()) {
                    try { Files.writeString(resolvedFilePath, existing); } catch (Exception ignored) {}
                    this.installationId = existing;
                    log.info("Migrated installation ID from legacy user.home: {}", mask(existing));
                    return;
                }
            }

            String newId = UUID.randomUUID().toString();
            Files.writeString(resolvedFilePath, newId);
            this.installationId = newId;
            log.info("Created new installation ID: {}", mask(newId));
        } catch (IOException e) {
            throw new IllegalStateException("Failed to persist installation ID at " + resolvedFilePath, e);
        }
    }

    public String getInstallationId() {
        return installationId;
    }

    public Path getFilePath() {
        return resolvedFilePath != null ? resolvedFilePath : Paths.get(System.getProperty("user.home"), ".librairiepro", "installation.id");
    }

    private String mask(String s) {
        if (s == null || s.length() < 12) return s;
        return s.substring(0, 8) + "..." + s.substring(s.length() - 4);
    }
}
