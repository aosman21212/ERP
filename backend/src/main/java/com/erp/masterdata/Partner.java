package com.erp.masterdata;

import com.erp.accounting.Account;
import com.erp.config.FiscalPosition;
import com.erp.config.PaymentTerm;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "partners")
@Getter
@Setter
public class Partner {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(name = "is_company", nullable = false)
    private boolean company = true;

    @Column(name = "is_customer", nullable = false)
    private boolean customer = false;

    @Column(name = "is_vendor", nullable = false)
    private boolean vendor = false;

    @Column(name = "english_name")
    private String englishName;

    private String email;
    private String phone;
    private String mobile;
    private String website;
    private String address;

    private String street;
    private String neighborhood;
    private String city;
    private String state;
    private String zip;
    private String country;

    @Column(name = "building_number")
    private String buildingNumber;

    @Column(name = "plot_identification")
    private String plotIdentification;

    @Column(name = "commercial_registration")
    private String commercialRegistration;

    private String vat;
    private String language = "English (US)";
    private String tags;

    @Column(name = "partner_revenue_type")
    private String partnerRevenueType;

    private String salesperson;

    @Column(name = "sales_team")
    private String salesTeam;

    @ManyToOne
    @JoinColumn(name = "payment_term_id")
    private PaymentTerm paymentTerm;

    private String pricelist;
    private String buyer;

    @ManyToOne
    @JoinColumn(name = "purchase_payment_term_id")
    private PaymentTerm purchasePaymentTerm;

    @Column(name = "receipt_reminder")
    private boolean receiptReminder = false;

    @Column(name = "supplier_currency")
    private String supplierCurrency = "SAR";

    @ManyToOne
    @JoinColumn(name = "fiscal_position_id")
    private FiscalPosition fiscalPosition;

    @Column(name = "credit_limit")
    private BigDecimal creditLimit = BigDecimal.ZERO;

    @Column(name = "company_id")
    private String companyId;

    private String reference;

    @Column(name = "company_name")
    private String companyName;

    private String industry;

    @Column(name = "customer_location")
    private String customerLocation = "Partner Locations/Customers";

    @Column(name = "supplier_location")
    private String supplierLocation = "Partner Locations/Vendors";

    @Column(name = "einvoice_format")
    private String einvoiceFormat;

    @ManyToOne
    @JoinColumn(name = "property_account_receivable_id")
    private Account accountReceivable;

    @ManyToOne
    @JoinColumn(name = "property_account_payable_id")
    private Account accountPayable;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "sale_order_warning", columnDefinition = "TEXT")
    private String saleOrderWarning;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at")
    private Instant updatedAt;

    @OneToMany(mappedBy = "partner", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<PartnerContact> contacts = new ArrayList<>();

    @OneToMany(mappedBy = "partner", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<PartnerBankAccount> bankAccounts = new ArrayList<>();

    public void addContact(PartnerContact c) {
        c.setPartner(this);
        contacts.add(c);
    }

    public void addBankAccount(PartnerBankAccount b) {
        b.setPartner(this);
        bankAccounts.add(b);
    }
}
