package com.erp.sales;

import com.erp.masterdata.Product;
import com.erp.masterdata.Tax;
import com.erp.masterdata.Uom;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "sale_order_lines")
@Getter
@Setter
public class SaleOrderLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "order_id")
    private SaleOrder order;

    @ManyToOne
    @JoinColumn(name = "product_id")
    private Product product;

    private String description;

    @Column(nullable = false)
    private BigDecimal quantity = BigDecimal.ONE;

    @ManyToOne
    @JoinColumn(name = "uom_id")
    private Uom uom;

    @Column(name = "unit_price", nullable = false)
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @Column(nullable = false)
    private BigDecimal discount = BigDecimal.ZERO;

    @ManyToOne
    @JoinColumn(name = "tax_id")
    private Tax tax;

    @Column(nullable = false)
    private BigDecimal subtotal = BigDecimal.ZERO;
}
