package com.erp.accounting;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface JournalEntryLineRepository extends JpaRepository<JournalEntryLine, Long> {

    @Query("""
        SELECT l FROM JournalEntryLine l
        JOIN FETCH l.account a
        JOIN FETCH l.entry e
        JOIN FETCH e.journal
        LEFT JOIN FETCH l.partner
        ORDER BY e.entryDate DESC, l.id DESC
        """)
    List<JournalEntryLine> findAllWithDetails();

    @Query("""
        SELECT l FROM JournalEntryLine l
        JOIN FETCH l.account a
        JOIN FETCH l.entry e
        LEFT JOIN FETCH l.partner
        WHERE l.reconciled = false
          AND l.amountResidual <> 0
          AND (:accountId IS NULL OR a.id = :accountId)
        ORDER BY e.entryDate
        """)
    List<JournalEntryLine> findOpenItems(Long accountId);

    @Query("""
        SELECT l FROM JournalEntryLine l
        JOIN FETCH l.account a
        JOIN FETCH l.entry e
        LEFT JOIN FETCH l.partner p
        WHERE l.reconciled = false
          AND l.amountResidual <> 0
          AND a.code = :accountCode
          AND (:partnerId IS NULL OR p.id = :partnerId)
        ORDER BY e.entryDate ASC, l.id ASC
        """)
    List<JournalEntryLine> findOpenItemsByAccountAndPartner(String accountCode, Long partnerId);

    long countByAccountId(Long accountId);
}
