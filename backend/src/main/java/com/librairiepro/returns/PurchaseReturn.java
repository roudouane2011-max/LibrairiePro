package com.librairiepro.returns;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "purchase_returns")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PurchaseReturn {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "return_number", nullable = false, unique = true, length = 30)
    private String returnNumber;

    @Column(name = "po_id") private Long poId;
    @Column(name = "supplier_id", nullable = false) private Long supplierId;
    @Column(name = "user_id") private Long userId;

    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal total;
    @Column(length = 500) private String reason;

    @Column(name = "accounting_posted", nullable = false)
    @Builder.Default
    private Boolean accountingPosted = false;

    @Column(name = "journal_entry_id")
    private Long journalEntryId;

    @Column(name = "commercial_register_id")
    private Long commercialRegisterId;

    @Column(name = "created_at", nullable = false, updatable = false) private Instant createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) createdAt = Instant.now();
        if (total == null) total = BigDecimal.ZERO;
    }
}
