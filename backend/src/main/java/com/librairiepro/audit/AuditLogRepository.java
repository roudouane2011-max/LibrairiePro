package com.librairiepro.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    @Query(value = """
        SELECT a FROM AuditLog a
        WHERE (:q = '' OR
               LOWER(a.username)    LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(a.action)      LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(a.entityType)  LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(a.description) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:action = '' OR a.action = :action)
          AND (:entityType = '' OR a.entityType = :entityType)
          AND a.createdAt >= :from
          AND a.createdAt <= :to
        ORDER BY a.createdAt DESC
        """,
        countQuery = """
        SELECT COUNT(a) FROM AuditLog a
        WHERE (:q = '' OR
               LOWER(a.username)    LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(a.action)      LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(a.entityType)  LIKE LOWER(CONCAT('%', :q, '%')) OR
               LOWER(a.description) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:action = '' OR a.action = :action)
          AND (:entityType = '' OR a.entityType = :entityType)
          AND a.createdAt >= :from
          AND a.createdAt <= :to
        """)
    Page<AuditLog> search(@Param("q") String q,
                          @Param("action") String action,
                          @Param("entityType") String entityType,
                          @Param("from") Instant from,
                          @Param("to") Instant to,
                          Pageable pageable);
}
