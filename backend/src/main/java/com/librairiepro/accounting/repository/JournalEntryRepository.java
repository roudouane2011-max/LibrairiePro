package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.JournalEntry;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface JournalEntryRepository extends JpaRepository<JournalEntry, Long>, org.springframework.data.jpa.repository.JpaSpecificationExecutor<JournalEntry> {

    Optional<JournalEntry> findByEntryNumber(String entryNumber);

    Optional<JournalEntry> findBySourceDocument(String sourceDocument);

    Optional<JournalEntry> findBySourceKey(String sourceKey);

    boolean existsBySourceKey(String sourceKey);

    default Page<JournalEntry> search(String q,
                                      String type,
                                      Long registerId,
                                      LocalDate from,
                                      LocalDate to,
                                      Pageable pageable) {
        org.springframework.data.jpa.domain.Specification<JournalEntry> spec = (root, query, cb) -> {
            java.util.List<jakarta.persistence.criteria.Predicate> predicates = new java.util.ArrayList<>();
            if (registerId != null) {
                predicates.add(cb.equal(root.get("commercialRegisterId"), registerId));
            }
            if (type != null && !type.isBlank()) {
                predicates.add(cb.equal(root.get("entryType"), type.trim()));
            }
            if (from != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("entryDate"), from));
            }
            if (to != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("entryDate"), to));
            }
            if (q != null && !q.isBlank()) {
                String pattern = "%" + q.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                    cb.like(cb.lower(root.get("entryNumber")), pattern),
                    cb.like(cb.lower(root.get("sourceDocument")), pattern),
                    cb.like(cb.lower(root.get("description")), pattern)
                ));
            }
            return predicates.isEmpty() ? cb.conjunction() : cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };
        return findAll(spec, pageable);
    }

    long countByCommercialRegisterId(Long commercialRegisterId);
}
