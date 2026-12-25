package com.librairiepro.audit;

import com.librairiepro.auth.UserPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.time.Instant;

@Service
@Transactional
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    /** Log an action using the current security context. */
    public void log(String action, String entityType, Long entityId, String description) {
        try {
            AuditLog entry = AuditLog.builder()
                    .action(action)
                    .entityType(entityType)
                    .entityId(entityId)
                    .description(truncate(description, 1000))
                    .build();

            var auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof UserPrincipal principal) {
                entry.setUserId(principal.getUser().getId());
                entry.setUsername(principal.getUsername());
            } else if (auth != null && auth.getName() != null) {
                entry.setUsername(auth.getName());
            }

            try {
                var attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
                if (attrs != null) {
                    HttpServletRequest req = attrs.getRequest();
                    entry.setIpAddress(clientIp(req));
                    String ua = req.getHeader("User-Agent");
                    entry.setUserAgent(truncate(ua, 500));
                }
            } catch (Exception ignored) {}

            repository.save(entry);
        } catch (Exception e) {
            // Never fail business logic because of audit
            log.warn("Failed to write audit log: {}", e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public Page<AuditLog> search(String q, String action, String entityType,
                                 Instant from, Instant to, int page, int size) {
        Pageable p = PageRequest.of(page, size);
        return repository.search(
                q == null ? "" : q.trim(),
                action == null ? "" : action,
                entityType == null ? "" : entityType,
                from == null ? Instant.EPOCH : from,
                to == null ? Instant.parse("9999-12-31T23:59:59Z") : to,
                p
        );
    }

    private String clientIp(HttpServletRequest req) {
        String xf = req.getHeader("X-Forwarded-For");
        if (xf != null && !xf.isBlank()) return xf.split(",")[0].trim();
        return req.getRemoteAddr();
    }

    private String truncate(String s, int max) {
        if (s == null) return null;
        return s.length() > max ? s.substring(0, max - 3) + "..." : s;
    }
}
