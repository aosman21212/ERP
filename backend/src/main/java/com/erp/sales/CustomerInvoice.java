package com.erp.sales;

import com.erp.accounting.JournalEntry;
import com.erp.config.FiscalPosition;
import com.erp.config.PaymentTerm;
import com.erp.masterdata.Currency;
import com.erp.masterdata.Partner;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "customer_invoices")
@Getter
@Setter
public class CustomerInvoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @ManyToOne
    @JoinColumn(name = "sale_order_id")
    private SaleOrder saleOrder;

    @ManyToOne(optional = false)
    @JoinColumn(name = "partner_id")
    private Partner partner;

    @Column(name = "invoice_date", nullable = false)
    private LocalDate invoiceDate = LocalDate.now();

    @Column(name = "due_date")
    private LocalDate dueDate;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "payment_term_id")
    private PaymentTerm paymentTerm;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "currency_id")
    private Currency currency;

    @Column(columnDefinition = "TEXT")
    private String narration;

    // ----- Other Info: Invoice -----
    @Column(name = "customer_reference")
    private String customerReference;

    private String salesperson;

    @Column(name = "sales_team")
    private String salesTeam = "Sales";

    @Column(name = "recipient_bank")
    private String recipientBank;

    @Column(name = "payment_reference")
    private String paymentReference = "Standard communication";

    @Column(name = "delivery_date")
    private LocalDate deliveryDate;

    // ----- Other Info: Marketing -----
    private String campaign;
    private String medium;
    private String source;

    // ----- Other Info: Accounting -----
    @Column(name = "company_name")
    private String companyName = "YourCompany";

    private String incoterm;

    @Column(name = "incoterm_location")
    private String incotermLocation;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "fiscal_position_id")
    private FiscalPosition fiscalPosition;

    @Column(name = "inalterability_hash")
    private String inalterabilityHash;

    @Column(name = "zatca_qr_base64", columnDefinition = "TEXT")
    private String zatcaQrBase64;

    @Column(name = "payment_method")
    private String paymentMethod;

    @Column(name = "auto_post")
    private String autoPost = "No";

    @Column(nullable = false)
    private boolean reviewed = false;

    @Column(name = "document_type", nullable = false)
    private String documentType = "INVOICE";   // INVOICE | CREDIT_NOTE

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reversed_invoice_id")
    private CustomerInvoice reversedInvoice;

    @Column(nullable = false)
    private String state = "DRAFT";   // DRAFT, POSTED, PAID (PAID = paid invoice or refunded credit note)

    @Column(name = "amount_untaxed", nullable = false)
    private BigDecimal amountUntaxed = BigDecimal.ZERO;

    @Column(name = "amount_tax", nullable = false)
    private BigDecimal amountTax = BigDecimal.ZERO;

    @Column(name = "amount_total", nullable = false)
    private BigDecimal amountTotal = BigDecimal.ZERO;

    @ManyToOne
    @JoinColumn(name = "journal_entry_id")
    private JournalEntry journalEntry;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @OneToMany(mappedBy = "invoice", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<CustomerInvoiceLine> lines = new ArrayList<>();

    public void addLine(CustomerInvoiceLine line) {
        line.setInvoice(this);
        this.lines.add(line);
    }
}
