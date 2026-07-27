package com.erp.accounting.dto;

public record OnboardingStatusDto(
        boolean accountingDismissed,
        boolean invoicingDismissed,
        boolean fiscalPeriodsConfigured,
        boolean bankAccountConfigured,
        boolean taxesConfigured,
        boolean chartOfAccountsConfigured,
        boolean openingBalancesSet,
        boolean companyDataConfigured,
        boolean documentLayoutConfigured,
        boolean hasInvoice,
        boolean onlinePaymentsConfigured,
        int accountingStepsDone,
        int accountingStepsTotal,
        int invoicingStepsDone,
        int invoicingStepsTotal
) {}
