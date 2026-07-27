package com.erp.accounting.dto;

import java.time.LocalDate;

public record CompanySettingsDto(
        Long id,
        LocalDate lockDate,
        LocalDate adviserLockDate,
        LocalDate fiscalYearStart,
        LocalDate fiscalYearEnd,
        String taxReturnPeriodicity,
        String companyName,
        String street,
        String city,
        String zip,
        String country,
        String phone,
        String email,
        String website,
        String vat,
        String district,
        String buildingNumber,
        String plotIdentification,
        String commercialRegistration,
        String identificationScheme,
        String fiscalLocalizationPackage,
        Long currencyId,
        String currencyCode,
        String logoUrl,
        String documentPrimaryColor,
        String documentFooter,
        String termsUrl,
        Boolean accountingOnboardingDismissed,
        Boolean invoicingOnboardingDismissed,
        Boolean openingBalancesSet
) {}
