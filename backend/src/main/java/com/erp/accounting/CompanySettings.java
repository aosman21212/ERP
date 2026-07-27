package com.erp.accounting;

import com.erp.masterdata.Currency;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "company_settings")
@Getter
@Setter
public class CompanySettings {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "lock_date")
    private LocalDate lockDate;

    @Column(name = "adviser_lock_date")
    private LocalDate adviserLockDate;

    @Column(name = "fiscal_year_start")
    private LocalDate fiscalYearStart;

    @Column(name = "fiscal_year_end")
    private LocalDate fiscalYearEnd;

    @Column(name = "tax_return_periodicity")
    private String taxReturnPeriodicity = "MONTHLY";

    @Column(name = "company_name")
    private String companyName = "YourCompany";

    private String street;
    private String city;
    private String zip;
    private String country;
    private String phone;
    private String email;
    private String website;
    private String vat;

    private String district;

    @Column(name = "building_number")
    private String buildingNumber;

    @Column(name = "plot_identification")
    private String plotIdentification;

    @Column(name = "commercial_registration")
    private String commercialRegistration;

    @Column(name = "identification_scheme")
    private String identificationScheme;

    @Column(name = "fiscal_localization_package", nullable = false)
    private String fiscalLocalizationPackage = "generic";

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "currency_id")
    private Currency currency;

    @Column(name = "logo_url", columnDefinition = "TEXT")
    private String logoUrl;

    @Column(name = "document_primary_color")
    private String documentPrimaryColor = "#714B67";

    @Column(name = "document_footer", columnDefinition = "TEXT")
    private String documentFooter;

    @Column(name = "terms_url")
    private String termsUrl;

    @Column(name = "accounting_onboarding_dismissed", nullable = false)
    private boolean accountingOnboardingDismissed;

    @Column(name = "invoicing_onboarding_dismissed", nullable = false)
    private boolean invoicingOnboardingDismissed;

    @Column(name = "opening_balances_set", nullable = false)
    private boolean openingBalancesSet;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();
}
