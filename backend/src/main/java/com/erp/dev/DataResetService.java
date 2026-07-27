package com.erp.dev;

import com.erp.common.BadRequestException;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DataResetService {

    private static final String TRANSACTION_TABLES = String.join(", ",
            "bank_statement_lines",
            "bank_statements",
            "batch_payment_lines",
            "batch_payments",
            "stock_moves",
            "fiscal_year_closings",
            "deferred_schedules",
            "analytic_lines",
            "budget_lines",
            "budgets",
            "assets",
            "journal_entry_lines",
            "journal_entries",
            "payments",
            "customer_invoice_lines",
            "customer_invoices",
            "vendor_bill_lines",
            "vendor_bills",
            "sale_order_optional_lines",
            "sale_order_lines",
            "sale_orders",
            "purchase_order_lines",
            "purchase_orders"
    );

    private static final String MASTER_CONFIG_TABLES = String.join(", ",
            "partner_contacts",
            "partner_bank_accounts",
            "partners",
            "products",
            "fiscal_position_tax_maps",
            "reconciliation_models",
            "bank_accounts",
            "fiscal_positions",
            "payment_terms",
            "follow_up_levels",
            "account_tags",
            "account_groups",
            "horizontal_groups",
            "payment_methods",
            "payment_providers",
            "payment_tokens",
            "payment_transactions",
            "online_sync_connections",
            "accounting_report_configs",
            "asset_models",
            "product_categories",
            "cash_roundings",
            "budgetary_positions",
            "analytic_plans",
            "analytic_distribution_models",
            "analytic_accounts",
            "transfer_rules"
    );

    private final EntityManager entityManager;
    private final DemoSeedService demoSeedService;
    private final ReferenceSeedService referenceSeedService;

    public DataResetService(EntityManager entityManager,
                            DemoSeedService demoSeedService,
                            ReferenceSeedService referenceSeedService) {
        this.entityManager = entityManager;
        this.demoSeedService = demoSeedService;
        this.referenceSeedService = referenceSeedService;
    }

    @Transactional
    public void reset(ResetMode mode) {
        truncate(TRANSACTION_TABLES);
        resetProductQuantities();
        resetCompanySettingsFlags();

        if (mode == ResetMode.ALL) {
            truncate(MASTER_CONFIG_TABLES);
            demoSeedService.seed();
        }
        referenceSeedService.ensureSeeded();
    }

    public void validateConfirm(String confirm) {
        if (!"DELETE".equals(confirm)) {
            throw new BadRequestException("Type DELETE to confirm reset");
        }
    }

    private void truncate(String tables) {
        entityManager.createNativeQuery(
                "TRUNCATE TABLE " + tables + " RESTART IDENTITY CASCADE"
        ).executeUpdate();
        entityManager.flush();
        entityManager.clear();
    }

    private void resetProductQuantities() {
        entityManager.createNativeQuery("UPDATE products SET qty_on_hand = 0").executeUpdate();
    }

    private void resetCompanySettingsFlags() {
        entityManager.createNativeQuery("""
                UPDATE company_settings SET
                    lock_date = NULL,
                    adviser_lock_date = NULL,
                    opening_balances_set = FALSE,
                    accounting_onboarding_dismissed = FALSE,
                    invoicing_onboarding_dismissed = FALSE,
                    updated_at = now()
                """).executeUpdate();
    }
}
