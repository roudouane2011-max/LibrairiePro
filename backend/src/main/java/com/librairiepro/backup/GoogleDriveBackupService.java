package com.librairiepro.backup;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.librairiepro.settings.SystemSettingsService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

@Service
public class GoogleDriveBackupService {

    private static final Logger log = LoggerFactory.getLogger(GoogleDriveBackupService.class);

    private final SystemSettingsService settingsService;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public GoogleDriveBackupService(SystemSettingsService settingsService, ObjectMapper objectMapper) {
        this.settingsService = settingsService;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(20))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();
    }

    public record UploadResult(boolean success, String message, String fileId) {}

    public UploadResult upload(Path filePath, String fileName) {
        if (!Files.exists(filePath)) {
            return new UploadResult(false, "ملف النسخة الاحتياطية غير موجود: " + fileName, null);
        }

        String mode = settingsService.get("backup.gdrive_mode");
        if (mode == null || mode.isBlank()) mode = "WEBHOOK";

        try {
            if ("FOLDER".equalsIgnoreCase(mode)) {
                return uploadToLocalDriveFolder(filePath, fileName);
            } else {
                return uploadViaWebhook(filePath, fileName);
            }
        } catch (Exception e) {
            log.error("Failed to upload backup to Google Drive: {}", e.getMessage(), e);
            return new UploadResult(false, "فشل الرفع إلى Google Drive: " + e.getMessage(), null);
        }
    }

    private UploadResult uploadToLocalDriveFolder(Path filePath, String fileName) throws IOException {
        String folderPath = settingsService.get("backup.gdrive_folder_path");
        if (folderPath == null || folderPath.trim().isEmpty()) {
            return new UploadResult(false, "لم يتم تحديد مسار مجلد Google Drive للمزامنة", null);
        }

        Path destFolder = Paths.get(folderPath.trim());
        Files.createDirectories(destFolder);
        Path destFile = destFolder.resolve(fileName);
        Files.copy(filePath, destFile, StandardCopyOption.REPLACE_EXISTING);

        log.info("Backup copied to Google Drive sync folder: {}", destFile);
        return new UploadResult(true, "تم النسخ إلى مجلد Google Drive بنجاح للمزامنة التلقائية", destFile.toString());
    }

    private UploadResult uploadViaWebhook(Path filePath, String fileName) throws Exception {
        String webhookUrl = settingsService.get("backup.gdrive_webhook_url");
        if (webhookUrl == null || webhookUrl.trim().isEmpty()) {
            return new UploadResult(false, "لم يتم إدخال رابط Webhook الخاص بـ Google Drive", null);
        }

        byte[] bytes = Files.readAllBytes(filePath);
        String base64Content = Base64.getEncoder().encodeToString(bytes);

        Map<String, Object> payload = new HashMap<>();
        payload.put("action", "upload");
        payload.put("fileName", fileName);
        payload.put("fileSize", bytes.length);
        payload.put("fileContentBase64", base64Content);
        payload.put("folderName", "LibrairiePro_Backups");
        payload.put("uploadedAt", Instant.now().toString());

        String json = objectMapper.writeValueAsString(payload);

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(webhookUrl.trim()))
                .timeout(Duration.ofSeconds(120))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(json))
                .build();

        log.info("Uploading backup to Google Drive webhook: {}", webhookUrl);
        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() >= 200 && response.statusCode() < 300) {
            String fileId = null;
            try {
                JsonNode resJson = objectMapper.readTree(response.body());
                if (resJson.has("fileId")) {
                    fileId = resJson.get("fileId").asText();
                } else if (resJson.has("url")) {
                    fileId = resJson.get("url").asText();
                }
            } catch (Exception ignored) {}

            log.info("Google Drive upload successful. Response: {}", response.body());
            return new UploadResult(true, "تم الرفع إلى Google Drive بنجاح!", fileId != null ? fileId : "SUCCESS");
        } else {
            log.warn("Google Drive upload failed with status {}: {}", response.statusCode(), response.body());
            return new UploadResult(false, "فشل الاتصال بـ Google Drive (كود " + response.statusCode() + "): " + response.body(), null);
        }
    }

    public Map<String, Object> testConnection() {
        Map<String, Object> res = new HashMap<>();
        String mode = settingsService.get("backup.gdrive_mode");
        if (mode == null || mode.isBlank()) mode = "WEBHOOK";

        try {
            if ("FOLDER".equalsIgnoreCase(mode)) {
                String path = settingsService.get("backup.gdrive_folder_path");
                if (path == null || path.trim().isEmpty()) {
                    res.put("success", false);
                    res.put("message", "يرجى تحديد مسار مجلد Google Drive");
                    return res;
                }
                Path p = Paths.get(path.trim());
                Files.createDirectories(p);
                Path testFile = p.resolve(".test_write.tmp");
                Files.writeString(testFile, "test");
                Files.deleteIfExists(testFile);
                res.put("success", true);
                res.put("message", "المسار صالح وقابل للكتابة بنجاح: " + path);
            } else {
                String url = settingsService.get("backup.gdrive_webhook_url");
                if (url == null || url.trim().isEmpty()) {
                    res.put("success", false);
                    res.put("message", "يرجى إدخال رابط Webhook لـ Google Drive");
                    return res;
                }
                Map<String, Object> payload = Map.of(
                        "action", "ping",
                        "test", true,
                        "timestamp", Instant.now().toString()
                );
                String json = objectMapper.writeValueAsString(payload);
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create(url.trim()))
                        .timeout(Duration.ofSeconds(15))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString(json))
                        .build();
                HttpResponse<String> response = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (response.statusCode() >= 200 && response.statusCode() < 400) {
                    res.put("success", true);
                    res.put("message", "تم الاتصال بنجاح بـ Google Drive!");
                } else {
                    res.put("success", false);
                    res.put("message", "فشل الرد من الرابط (كود " + response.statusCode() + "): " + response.body());
                }
            }
        } catch (Exception e) {
            res.put("success", false);
            res.put("message", "خطأ في الاتصال: " + e.getMessage());
        }
        return res;
    }
}
