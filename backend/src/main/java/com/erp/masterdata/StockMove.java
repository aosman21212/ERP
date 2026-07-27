package com.erp.masterdata;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "stock_moves")
@Getter
@Setter
public class StockMove {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id")
    private Product product;
    @Column(nullable = false)
    private BigDecimal quantity;
    @Column(name = "unit_cost", nullable = false)
    private BigDecimal unitCost = BigDecimal.ZERO;
    @Column(name = "move_type", nullable = false)
    private String moveType;
    private String reference;
    @Column(name = "move_date", nullable = false)
    private LocalDate moveDate = LocalDate.now();
    @Column(name = "journal_entry_id")
    private Long journalEntryId;
}
