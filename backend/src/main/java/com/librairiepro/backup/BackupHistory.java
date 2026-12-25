package com.librairiepro.backup;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "backup_history")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class BackupHistory {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "file_name", nullable = false, length = 200)
    private String fileName;

    @Column(name = "file_size", nullable = false)
    private Long fileSize;

    @Column(name = "backup_type", nullable = false, length = 20)
    private String backupType;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(length = 1000)
    private String message;

    @Column(name = "gdrive_status", length = 50)
    @Builder.Default
    private String gdriveStatus = "NOT_SYNCED";

    @Column(name = "gdrive_file_id", length = 255)
    private String gdriveFileId;

    @Column(name = "gdrive_uploaded_at")
    private Instant gdriveUploadedAt;

    @Column(name = "created_by")
    private Long createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) createdAt = Instant.now();
        if (fileSize == null) fileSize = 0L;
        if (status == null) status = "SUCCESS";
        if (backupType == null) backupType = "MANUAL";
        if (gdriveStatus == null) gdriveStatus = "NOT_SYNCED";
    }
}
