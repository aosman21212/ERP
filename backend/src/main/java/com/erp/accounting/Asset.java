package com.erp.accounting;

import com.erp.config.AssetModel;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "assets")
@Getter
@Setter
public class Asset {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    /** Legacy category / free-text group label */
    private String category;

    @Column(name = "asset_group")
    private String assetGroup;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "asset_model_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private AssetModel assetModel;

    @Column(name = "purchase_value", nullable = false)
    private BigDecimal purchaseValue = BigDecimal.ZERO;

    /** Not depreciable / salvage value */
    @Column(name = "salvage_value", nullable = false)
    private BigDecimal salvageValue = BigDecimal.ZERO;

    @Column(name = "acquisition_date", nullable = false)
    private LocalDate acquisitionDate = LocalDate.now();

    @Column(name = "prorata_date")
    private LocalDate prorataDate;

    @Column(name = "useful_life_months", nullable = false)
    private int usefulLifeMonths = 60;

    @Column(name = "duration_value", nullable = false)
    private int durationValue = 5;

    @Column(name = "duration_unit", nullable = false)
    private String durationUnit = "YEARS"; // YEARS, MONTHS

    /** STRAIGHT_LINE (Odoo) / LINEAR */
    @Column(nullable = false)
    private String method = "STRAIGHT_LINE";

    @Column(nullable = false)
    private String computation = "CONSTANT_PERIODS";

    @Column(name = "accumulated_depreciation", nullable = false)
    private BigDecimal accumulatedDepreciation = BigDecimal.ZERO;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "fixed_asset_account_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Account fixedAssetAccount;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "depreciation_account_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Account depreciationAccount;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "expense_account_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Account expenseAccount;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "journal_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Journal journal;

    @Column(nullable = false)
    private String state = "DRAFT";   // DRAFT, RUNNING, CLOSED

    @Transient
    public BigDecimal getBookValue() {
        BigDecimal purchase = purchaseValue != null ? purchaseValue : BigDecimal.ZERO;
        BigDecimal accum = accumulatedDepreciation != null ? accumulatedDepreciation : BigDecimal.ZERO;
        return purchase.subtract(accum).max(BigDecimal.ZERO);
    }

    @Transient
    public BigDecimal getDepreciableValue() {
        BigDecimal purchase = purchaseValue != null ? purchaseValue : BigDecimal.ZERO;
        BigDecimal salvage = salvageValue != null ? salvageValue : BigDecimal.ZERO;
        return purchase.subtract(salvage).max(BigDecimal.ZERO);
    }
}
