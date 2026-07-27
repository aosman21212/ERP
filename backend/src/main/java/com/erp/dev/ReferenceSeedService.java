package com.erp.dev;

import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Re-seeds chart of accounts and journals when missing (e.g. after accidental wipe).
 * Flyway migrations normally populate these; this is a safety net for dev/test resets.
 */
@Service
public class ReferenceSeedService {

    private final EntityManager entityManager;

    public ReferenceSeedService(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    @Transactional
    public void ensureSeeded() {
        Number accountCount = (Number) entityManager
                .createNativeQuery("SELECT COUNT(*) FROM accounts")
                .getSingleResult();
        if (accountCount.longValue() == 0) {
            seedAccounts();
        }

        Number journalCount = (Number) entityManager
                .createNativeQuery("SELECT COUNT(*) FROM journals")
                .getSingleResult();
        if (journalCount.longValue() == 0) {
            seedJournals();
        }
    }

    private void seedAccounts() {
        entityManager.createNativeQuery("""
                INSERT INTO accounts (code, name, type, allow_reconciliation, deprecated) VALUES
                ('101401', 'Bank', 'Bank and Cash', TRUE, FALSE),
                ('101403', 'Outstanding Receipts', 'Current Assets', FALSE, FALSE),
                ('101404', 'Outstanding Payments', 'Current Assets', FALSE, FALSE),
                ('101405', 'Cash', 'Bank and Cash', TRUE, FALSE),
                ('110100', 'Stock Valuation', 'Current Assets', FALSE, FALSE),
                ('121000', 'Account Receivable', 'Receivable', TRUE, FALSE),
                ('132000', 'Tax Receivable', 'Receivable', TRUE, FALSE),
                ('151000', 'Fixed Asset', 'Fixed Assets', FALSE, FALSE),
                ('151100', 'Accumulated Depreciation', 'Fixed Assets', FALSE, FALSE),
                ('201100', 'Credit Card', 'Credit Card', FALSE, FALSE),
                ('211000', 'Account Payable', 'Payable', TRUE, FALSE),
                ('252000', 'Tax Payable', 'Payable', TRUE, FALSE),
                ('301000', 'Capital', 'Equity', FALSE, FALSE),
                ('999998', 'Accumulated Retained Earnings', 'Current Year Earnings', FALSE, FALSE),
                ('400000', 'Product Sales', 'Income', FALSE, FALSE),
                ('500000', 'Cost of Goods Sold', 'Cost of Revenue', FALSE, FALSE),
                ('600000', 'Expenses', 'Expenses', FALSE, FALSE),
                ('650000', 'Depreciation Expense', 'Expenses', FALSE, FALSE)
                """).executeUpdate();
    }

    private void seedJournals() {
        entityManager.createNativeQuery("""
                INSERT INTO journals (code, name, type, default_account_id)
                SELECT 'SAL', 'Sales Journal', 'SALE', NULL
                WHERE NOT EXISTS (SELECT 1 FROM journals WHERE code = 'SAL')
                """).executeUpdate();
        entityManager.createNativeQuery("""
                INSERT INTO journals (code, name, type, default_account_id)
                SELECT 'PUR', 'Purchase Journal', 'PURCHASE', NULL
                WHERE NOT EXISTS (SELECT 1 FROM journals WHERE code = 'PUR')
                """).executeUpdate();
        entityManager.createNativeQuery("""
                INSERT INTO journals (code, name, type, default_account_id)
                SELECT 'BNK', 'Bank Journal', 'BANK', id FROM accounts WHERE code = '101401' LIMIT 1
                """).executeUpdate();
        entityManager.createNativeQuery("""
                INSERT INTO journals (code, name, type, default_account_id)
                SELECT 'CSH', 'Cash Journal', 'CASH', id FROM accounts WHERE code = '101405' LIMIT 1
                """).executeUpdate();
        entityManager.createNativeQuery("""
                INSERT INTO journals (code, name, type, default_account_id)
                SELECT 'GEN', 'General Journal', 'GENERAL', NULL
                WHERE NOT EXISTS (SELECT 1 FROM journals WHERE code = 'GEN')
                """).executeUpdate();
    }
}
