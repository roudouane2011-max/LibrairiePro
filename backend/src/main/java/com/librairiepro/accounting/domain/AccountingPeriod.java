package com.librairiepro.accounting.domain;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "accounting_periods", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"fiscal_year_id", "period_number"})
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AccountingPeriod {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "fiscal_year_id", nullable = false)
    private FiscalYear fiscalYear;

    @Column(name = "period_number", nullable = false)
    private Integer periodNumber;

    @Column(nullable = false, length = 50)
    private String name;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Column(name = "is_closed", nullable = false)
    @Builder.Default
    private Boolean closed = false;

    @Column(name = "closed_at")
    private Instant closedAt;

    @Column(name = "closed_by")
    private Long closedBy;

    @PrePersist
    void prePersist() {
        if (closed == null) closed = false;
    }
}
