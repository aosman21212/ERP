package com.erp.config;

import com.erp.masterdata.Tax;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "fiscal_position_tax_maps")
@Getter
@Setter
public class FiscalPositionTaxMap {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "fiscal_position_id")
    private FiscalPosition fiscalPosition;

    @ManyToOne(optional = false)
    @JoinColumn(name = "source_tax_id")
    private Tax sourceTax;

    @ManyToOne(optional = false)
    @JoinColumn(name = "destination_tax_id")
    private Tax destinationTax;
}
