package com.librairiepro.backup;

import com.librairiepro.settings.SystemSettingsService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class BackupService {

    private static final Logger log = LoggerFactory.getLogger(BackupService.class);
    private static final DateTimeFormatter TS = DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss");

    @Value("${app.backup.directory}")
    private String backupDir;

    @Value("${app.backup.pg-dump-path}")
    private String pgDumpPath;

    @Value("${spring.datasource.url}")
    private String dbUrl;

    @Value("${spring.datasource.username}")
    private String dbUser;

    @Value("${spring.datasource.password}")
    private String dbPassword;

    private final BackupHistoryRepository historyRepository;
    private final GoogleDriveBackupService googleDriveService;
    private final SystemSettingsService settingsService;

    public BackupService(BackupHistoryRepository historyRepository,
                         GoogleDriveBackupService googleDriveService,
                         SystemSettingsService settingsService) {
        this.historyRepository = historyRepository;
        this.googleDriveService = googleDriveService;
        this.settingsService = settingsService;
    }

    @Transactional
    public BackupHistory create(Long userId) throws IOException, InterruptedException {
        Path dir = Paths.get(backupDir);
        Files.createDirectories(dir);

        String fileName = "librairiepro_" + LocalDateTime.now().format(TS) + ".sql";
        Path target = dir.resolve(fileName);

        // Parse JDBC URL: jdbc:postgresql://localhost:5432/librairiepro
        String host = "localhost";
        String port = "5432";
        String dbName = "librairiepro";

        if (dbUrl.startsWith("jdbc:postgresql://")) {
            String rest = dbUrl.substring("jdbc:postgresql://".length());
            int slash = rest.indexOf('/');
            if (slash > 0) {
                String hostPort = rest.substring(0, slash);
                dbName = rest.substring(slash + 1);
                int colon = hostPort.indexOf(':');
                if (colon > 0) {
                    host = hostPort.substring(0, colon);
                    port = hostPort.substring(colon + 1);
                } else {
                    host = hostPort;
                }
            }
        }

        List<String> cmd = new ArrayList<>();
        cmd.add(pgDumpPath);
        cmd.add("-h"); cmd.add(host);
        cmd.add("-p"); cmd.add(port);
        cmd.add("-U"); cmd.add(dbUser);
        cmd.add("-d"); cmd.add(dbName);
        cmd.add("-F"); cmd.add("p");
        cmd.add("-f"); cmd.add(target.toString());

        log.info("Running backup: {}", String.join(" ", cmd));

        ProcessBuilder pb = new ProcessBuilder(cmd);
        pb.environment().put("PGPASSWORD", dbPassword);
        pb.redirectErrorStream(true);

        Process proc = pb.start();

        StringBuilder output = new StringBuilder();
        try (var reader = new java.io.BufferedReader(
                new java.io.InputStreamReader(proc.getInputStream()))) {
            String line;
            while ((line = reader.readLine()) != null) {
                output.append(line).append('\n');
            }
        }

        int exit = proc.waitFor();

        BackupHistory history = BackupHistory.builder()
                .fileName(fileName)
                .fileSize(exit == 0 && Files.exists(target) ? Files.size(target) : 0L)
                .backupType("MANUAL")
                .status(exit == 0 ? "SUCCESS" : "FAILED")
                .message(exit == 0 ? "Backup completed" :
                        ("Exit code " + exit + ": " + output.toString().trim()))
                .createdBy(userId)
                .gdriveStatus("NOT_SYNCED")
                .build();

        BackupHistory saved = historyRepository.save(history);

        // Automatic upload to Google Drive if enabled
        if (exit == 0 && "true".equalsIgnoreCase(settingsService.get("backup.gdrive_enabled"))) {
            try {
                var res = googleDriveService.upload(target, fileName);
                if (res.success()) {
                    saved.setGdriveStatus("SYNCED");
                    saved.setGdriveFileId(res.fileId());
                    saved.setGdriveUploadedAt(Instant.now());
                } else {
                    saved.setGdriveStatus("FAILED");
                }
                saved = historyRepository.save(saved);
            } catch (Exception ex) {
                log.warn("Automatic Google Drive upload failed: {}", ex.getMessage());
                saved.setGdriveStatus("FAILED");
                saved = historyRepository.save(saved);
            }
        }

        return saved;
    }

    @Transactional
    public BackupHistory uploadToGoogleDrive(Long id) {
        BackupHistory h = historyRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("النسخة الاحتياطية غير موجودة: " + id));

        Path target = Paths.get(backupDir).resolve(h.getFileName());
        var res = googleDriveService.upload(target, h.getFileName());
        if (res.success()) {
            h.setGdriveStatus("SYNCED");
            h.setGdriveFileId(res.fileId());
            h.setGdriveUploadedAt(Instant.now());
        } else {
            h.setGdriveStatus("FAILED");
            throw new IllegalStateException(res.message());
        }
        return historyRepository.save(h);
    }

    public Map<String, Object> testGoogleDrive() {
        return googleDriveService.testConnection();
    }

    @Transactional(readOnly = true)
    public Page<BackupHistory> list(int page, int size) {
        Pageable p = PageRequest.of(page, size);
        return historyRepository.findAllByOrderByCreatedAtDesc(p);
    }

    @Transactional(readOnly = true)
    public Path getBackupFile(String fileName) {
        if (fileName == null || fileName.contains("..") || fileName.contains("/") || fileName.contains("\\")) {
            throw new IllegalArgumentException("Invalid file name");
        }
        Path p = Paths.get(backupDir).resolve(fileName);
        if (!Files.exists(p)) {
            throw new IllegalArgumentException("Backup file not found: " + fileName);
        }
        return p;
    }

    @Transactional
    public void delete(Long id) throws IOException {
        BackupHistory h = historyRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Backup not found: " + id));

        Path p = Paths.get(backupDir).resolve(h.getFileName());
        Files.deleteIfExists(p);
        historyRepository.delete(h);
    }
}
