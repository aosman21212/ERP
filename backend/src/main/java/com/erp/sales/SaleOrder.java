package com.erp.sales;

import com.erp.accounting.AnalyticAccount;
import com.erp.config.FiscalPosition;
import com.erp.masterdata.Partner;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "sale_orders")
@Getter
@Setter
public class SaleOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @ManyToOne(optional = false)
    @JoinColumn(name = "partner_id")
    private Partner partner;

    @Column(name = "order_date", nullable = false)
    private LocalDate orderDate = LocalDate.now();

    @Column(nullable = false)
    private String state = "DRAFT";

    @Column(name = "amount_untaxed", nullable = false)
    private BigDecimal amountUntaxed = BigDecimal.ZERO;

    @Column(name = "amount_tax", nullable = false)
    private BigDecimal amountTax = BigDecimal.ZERO;

    @Column(name = "amount_total", nullable = false)
    private BigDecimal amountTotal = BigDecimal.ZERO;

    private String salesperson;

    @Column(name = "sales_team")
    private String salesTeam = "Sales";

    @Column(name = "company_name")
    private String companyName = "YourCompany";

    @Column(name = "online_signature")
    private boolean onlineSignature = true;

    @Column(name = "online_payment")
    private boolean onlinePayment = false;

    @Column(name = "customer_reference")
    private String customerReference;

    private String tags;

    @ManyToOne
    @JoinColumn(name = "fiscal_position_id")
    private FiscalPosition fiscalPosition;

    @ManyToOne
    @JoinColumn(name = "analytic_account_id")
    private AnalyticAccount analyticAccount;

    @Column(name = "source_document")
    private String sourceDocument;

    private String opportunity;
    private String campaign;
    private String medium;
    private String source;

    @Column(name = "subscription_start_date")
    private LocalDate subscriptionStartDate;

    private String incoterm;

    @Column(name = "incoterm_location")
    private String incotermLocation;

    @Column(name = "shipping_policy")
    private String shippingPolicy = "ASAP";

    @Column(name = "delivery_date")
    private LocalDateTime deliveryDate;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at")
    private Instant updatedAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<SaleOrderLine> lines = new ArrayList<>();

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<SaleOrderOptionalLine> optionalLines = new ArrayList<>();

    public void addLine(SaleOrderLine line) {
        line.setOrder(this);
        this.lines.add(line);
    }

    public void addOptionalLine(SaleOrderOptionalLine line) {
        line.setOrder(this);
        this.optionalLines.add(line);
    }
}
