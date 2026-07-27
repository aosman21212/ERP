package com.erp.accounting;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "accounts")
@Getter
@Setter
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Getter(AccessLevel.NONE)
    private Long id;

    @Column(nullable = false, unique = true)
    @Getter(AccessLevel.NONE)
    private String code;

    @Column(nullable = false)
    @Getter(AccessLevel.NONE)
    private String name;

    @Column(nullable = false)
    private String type;   // Odoo account type e.g. Receivable, Payable, Income, Expenses

    @Column(name = "allow_reconciliation", nullable = false)
    private boolean allowReconciliation = false;

    @Column(nullable = false)
    private boolean deprecated = false;

    @Column(name = "default_tax_id")
    private Long defaultTaxId;

    @Column(name = "group_id")
    private Long groupId;

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }
}
