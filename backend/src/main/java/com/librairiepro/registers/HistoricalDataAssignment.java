package com.librairiepro.registers;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "historical_data_assignments")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class HistoricalDataAssignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "entity_type", nullable = false, length = 50)
    private String entityType; // 'SALE', 'PURCHASE', 'CUSTOMER_PAYMENT', 'SUPPLIER_PAYMENT', 'EXPENSE'

    @Column(name = "entity_id", nullable = false)
    private Long entityId;

    @Column(name = "entity_reference", length = 100)
    private String entityReference;

    @Column(name = "previous_register_id")
    private Long previousRegisterId;

    @Column(name = "new_register_id", nullable = false)
    private Long newRegisterId;

    @Column(name = "assigned_by")
    private Long assignedBy;

    @Column(name = "assigned_at", nullable = false)
    @Builder.Default
    private Instant assignedAt = Instant.now();

    @Column(length = 500)
    private String notes;
}
