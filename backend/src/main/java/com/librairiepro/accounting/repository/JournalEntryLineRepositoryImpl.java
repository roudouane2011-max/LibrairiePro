package com.librairiepro.accounting.repository;

import com.librairiepro.accounting.domain.JournalEntry;
import com.librairiepro.accounting.domain.JournalEntryLine;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.TypedQuery;
import jakarta.persistence.criteria.*;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Repository
public class JournalEntryLineRepositoryImpl implements JournalEntryLineRepositoryCustom {

    @PersistenceContext
    private EntityManager em;

    @Override
    public List<Object[]> aggregateTrialBalance(Long commercialRegisterId, LocalDate from, LocalDate to) {
        CriteriaBuilder cb = em.getCriteriaBuilder();
        CriteriaQuery<Object[]> cq = cb.createQuery(Object[].class);
        Root<JournalEntryLine> lineRoot = cq.from(JournalEntryLine.class);
        Join<JournalEntryLine, JournalEntry> entryJoin = lineRoot.join("journalEntry", JoinType.INNER);

        List<Predicate> predicates = new ArrayList<>();
        predicates.add(cb.equal(entryJoin.get("status"), "POSTED"));

        if (commercialRegisterId != null) {
            predicates.add(cb.equal(entryJoin.get("commercialRegisterId"), commercialRegisterId));
        }
        if (from != null) {
            predicates.add(cb.greaterThanOrEqualTo(entryJoin.get("entryDate"), from));
        }
        if (to != null) {
            predicates.add(cb.lessThanOrEqualTo(entryJoin.get("entryDate"), to));
        }

        cq.multiselect(
                lineRoot.get("accountCode"),
                cb.sum(lineRoot.get("debitAmount")),
                cb.sum(lineRoot.get("creditAmount"))
        );
        cq.where(predicates.toArray(new Predicate[0]));
        cq.groupBy(lineRoot.get("accountCode"));

        return em.createQuery(cq).getResultList();
    }

    @Override
    public List<Object[]> aggregateOpeningBalances(Long commercialRegisterId, LocalDate beforeDate) {
        CriteriaBuilder cb = em.getCriteriaBuilder();
        CriteriaQuery<Object[]> cq = cb.createQuery(Object[].class);
        Root<JournalEntryLine> lineRoot = cq.from(JournalEntryLine.class);
        Join<JournalEntryLine, JournalEntry> entryJoin = lineRoot.join("journalEntry", JoinType.INNER);

        List<Predicate> predicates = new ArrayList<>();
        predicates.add(cb.equal(entryJoin.get("status"), "POSTED"));

        if (commercialRegisterId != null) {
            predicates.add(cb.equal(entryJoin.get("commercialRegisterId"), commercialRegisterId));
        }
        if (beforeDate != null) {
            predicates.add(cb.lessThan(entryJoin.get("entryDate"), beforeDate));
        }

        cq.multiselect(
                lineRoot.get("accountCode"),
                cb.sum(lineRoot.get("debitAmount")),
                cb.sum(lineRoot.get("creditAmount"))
        );
        cq.where(predicates.toArray(new Predicate[0]));
        cq.groupBy(lineRoot.get("accountCode"));

        return em.createQuery(cq).getResultList();
    }

    @Override
    public List<JournalEntryLine> findForGeneralLedger(String accountCode, Long commercialRegisterId, LocalDate from, LocalDate to) {
        CriteriaBuilder cb = em.getCriteriaBuilder();
        CriteriaQuery<JournalEntryLine> cq = cb.createQuery(JournalEntryLine.class);
        Root<JournalEntryLine> lineRoot = cq.from(JournalEntryLine.class);
        Join<JournalEntryLine, JournalEntry> entryJoin = lineRoot.join("journalEntry", JoinType.INNER);

        List<Predicate> predicates = new ArrayList<>();
        predicates.add(cb.equal(lineRoot.get("accountCode"), accountCode));
        predicates.add(cb.equal(entryJoin.get("status"), "POSTED"));

        if (commercialRegisterId != null) {
            predicates.add(cb.equal(entryJoin.get("commercialRegisterId"), commercialRegisterId));
        }
        if (from != null) {
            predicates.add(cb.greaterThanOrEqualTo(entryJoin.get("entryDate"), from));
        }
        if (to != null) {
            predicates.add(cb.lessThanOrEqualTo(entryJoin.get("entryDate"), to));
        }

        cq.where(predicates.toArray(new Predicate[0]));
        cq.orderBy(
                cb.asc(entryJoin.get("entryDate")),
                cb.asc(entryJoin.get("id")),
                cb.asc(lineRoot.get("lineNumber"))
        );

        return em.createQuery(cq).getResultList();
    }

    @Override
    public List<JournalEntryLine> findForCustomerStatement(Long customerId, Long commercialRegisterId, LocalDate from, LocalDate to) {
        CriteriaBuilder cb = em.getCriteriaBuilder();
        CriteriaQuery<JournalEntryLine> cq = cb.createQuery(JournalEntryLine.class);
        Root<JournalEntryLine> lineRoot = cq.from(JournalEntryLine.class);
        Join<JournalEntryLine, JournalEntry> entryJoin = lineRoot.join("journalEntry", JoinType.INNER);

        List<Predicate> predicates = new ArrayList<>();
        predicates.add(cb.equal(lineRoot.get("customerId"), customerId));
        predicates.add(cb.equal(entryJoin.get("status"), "POSTED"));

        if (commercialRegisterId != null) {
            predicates.add(cb.equal(entryJoin.get("commercialRegisterId"), commercialRegisterId));
        }
        if (from != null) {
            predicates.add(cb.greaterThanOrEqualTo(entryJoin.get("entryDate"), from));
        }
        if (to != null) {
            predicates.add(cb.lessThanOrEqualTo(entryJoin.get("entryDate"), to));
        }

        cq.where(predicates.toArray(new Predicate[0]));
        cq.orderBy(
                cb.asc(entryJoin.get("entryDate")),
                cb.asc(entryJoin.get("id"))
        );

        return em.createQuery(cq).getResultList();
    }

    @Override
    public List<JournalEntryLine> findForSupplierStatement(Long supplierId, Long commercialRegisterId, LocalDate from, LocalDate to) {
        CriteriaBuilder cb = em.getCriteriaBuilder();
        CriteriaQuery<JournalEntryLine> cq = cb.createQuery(JournalEntryLine.class);
        Root<JournalEntryLine> lineRoot = cq.from(JournalEntryLine.class);
        Join<JournalEntryLine, JournalEntry> entryJoin = lineRoot.join("journalEntry", JoinType.INNER);

        List<Predicate> predicates = new ArrayList<>();
        predicates.add(cb.equal(lineRoot.get("supplierId"), supplierId));
        predicates.add(cb.equal(entryJoin.get("status"), "POSTED"));

        if (commercialRegisterId != null) {
            predicates.add(cb.equal(entryJoin.get("commercialRegisterId"), commercialRegisterId));
        }
        if (from != null) {
            predicates.add(cb.greaterThanOrEqualTo(entryJoin.get("entryDate"), from));
        }
        if (to != null) {
            predicates.add(cb.lessThanOrEqualTo(entryJoin.get("entryDate"), to));
        }

        cq.where(predicates.toArray(new Predicate[0]));
        cq.orderBy(
                cb.asc(entryJoin.get("entryDate")),
                cb.asc(entryJoin.get("id"))
        );

        return em.createQuery(cq).getResultList();
    }
}
