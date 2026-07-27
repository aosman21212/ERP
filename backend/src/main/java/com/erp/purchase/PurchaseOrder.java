package com.erp.purchase;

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
@Table(name = "purchase_orders")
@Getter
@Setter
public class PurchaseOrder {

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
    private String state = "DRAFT";   // DRAFT, CONFIRMED, DONE, CANCELLED

    @Column(name = "amount_untaxed", nullable = false)
    private BigDecimal amountUntaxed = BigDecimal.ZERO;

    @Column(name = "amount_tax", nullable = false)
    private BigDecimal amountTax = BigDecimal.ZERO;

    @Column(name = "amount_total", nullable = false)
    private BigDecimal amountTotal = BigDecimal.ZERO;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at")
    private Instant updatedAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<PurchaseOrderLine> lines = new ArrayList<>();

    public void addLine(PurchaseOrderLine line) {
        line.setOrder(this);
        this.lines.add(line);
    }
}
