package com.erp.purchase;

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
@Table(name = "vendor_bills")
@Getter
@Setter
public class VendorBill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @ManyToOne
    @JoinColumn(name = "purchase_order_id")
    private PurchaseOrder purchaseOrder;

    @ManyToOne(optional = false)
    @JoinColumn(name = "partner_id")
    private Partner partner;

    @Column(name = "bill_date", nullable = false)
    private LocalDate billDate = LocalDate.now();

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

    @Column(name = "vendor_reference")
    private String vendorReference;

    @Column(name = "recipient_bank")
    private String recipientBank;

    @Column(name = "payment_reference")
    private String paymentReference;

    @Column(name = "delivery_date")
    private LocalDate deliveryDate;

    @Column(name = "company_name")
    private String companyName = "YourCompany";

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "fiscal_position_id")
    private FiscalPosition fiscalPosition;

    @Column(name = "payment_method")
    private String paymentMethod;

    @Column(name = "auto_post")
    private String autoPost = "No";

    @Column(nullable = false)
    private boolean reviewed = false;

    @Column(nullable = false)
    private String state = "DRAFT";

    @Column(name = "amount_untaxed", nullable = false)
    private BigDecimal amountUntaxed = BigDecimal.ZERO;

    @Column(name = "amount_tax", nullable = false)
    private BigDecimal amountTax = BigDecimal.ZERO;

    @Column(name = "amount_total", nullable = false)
    private BigDecimal amountTotal = BigDecimal.ZERO;

    @ManyToOne
    @JoinColumn(name = "journal_entry_id")
    private JournalEntry journalEntry;

    /** BILL | CREDIT_NOTE (Odoo vendor bill / refund) */
    @Column(name = "document_type", nullable = false)
    private String documentType = "BILL";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reversed_bill_id")
    private VendorBill reversedBill;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @OneToMany(mappedBy = "bill", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<VendorBillLine> lines = new ArrayList<>();

    public void addLine(VendorBillLine line) {
        line.setBill(this);
        this.lines.add(line);
    }
}
