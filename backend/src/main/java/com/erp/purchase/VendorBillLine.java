package com.erp.purchase;

import com.erp.accounting.Account;
import com.erp.masterdata.Product;
import com.erp.masterdata.Tax;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "vendor_bill_lines")
@Getter
@Setter
public class VendorBillLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "bill_id")
    private VendorBill bill;

    @ManyToOne
    @JoinColumn(name = "product_id")
    private Product product;

    @ManyToOne
    @JoinColumn(name = "account_id")
    private Account account;

    private String description;

    @Column(nullable = false)
    private BigDecimal quantity = BigDecimal.ONE;

    @Column(name = "unit_price", nullable = false)
    private BigDecimal unitPrice = BigDecimal.ZERO;

    @ManyToOne
    @JoinColumn(name = "tax_id")
    private Tax tax;

    @Column(nullable = false)
    private BigDecimal subtotal = BigDecimal.ZERO;
}
