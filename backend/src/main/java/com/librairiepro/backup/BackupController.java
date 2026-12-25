package com.librairiepro.backup;

import com.librairiepro.auth.UserPrincipal;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.file.Path;
import java.util.Map;

@RestController
@RequestMapping("/api/backups")
public class BackupController {

    private final BackupService service;

    public BackupController(BackupService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public Page<BackupHistory> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return service.list(page, size);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public BackupHistory create(@AuthenticationPrincipal UserPrincipal principal) throws IOException, InterruptedException {
        Long userId = principal == null ? null : principal.getUser().getId();
        return service.create(userId);
    }

    @PostMapping("/{id}/upload-gdrive")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<BackupHistory> uploadToGoogleDrive(@PathVariable Long id) {
        return ResponseEntity.ok(service.uploadToGoogleDrive(id));
    }

    @PostMapping("/test-gdrive")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> testGoogleDrive() {
        return ResponseEntity.ok(service.testGoogleDrive());
    }

    @GetMapping("/{fileName}/download")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Resource> download(@PathVariable String fileName) {
        Path file = service.getBackupFile(fileName);
        Resource resource = new FileSystemResource(file);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .body(resource);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) throws IOException {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}
