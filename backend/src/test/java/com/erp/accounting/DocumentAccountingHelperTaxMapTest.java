package com.erp.accounting;

import com.erp.config.ConfigService;
import com.erp.config.FiscalPosition;
import com.erp.config.FiscalPositionTaxMap;
import com.erp.config.FiscalPositionTaxMapRepository;
import com.erp.masterdata.Tax;
import com.erp.masterdata.TaxRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DocumentAccountingHelperTaxMapTest {

    @Mock TaxRepository taxRepository;
    @Mock FiscalPositionTaxMapRepository fiscalPositionTaxMapRepository;
    @Mock ConfigService configService;
    @Mock AnalyticLineRepository analyticLineRepository;
    @Mock AnalyticAccountRepository analyticAccountRepository;

    private DocumentAccountingHelper helper;
    private Tax vat15;
    private Tax zero;
    private FiscalPosition exportFp;

    @BeforeEach
    void setUp() {
        helper = new DocumentAccountingHelper(
                taxRepository,
                fiscalPositionTaxMapRepository,
                configService,
                analyticLineRepository,
                analyticAccountRepository);

        vat15 = new Tax();
        vat15.setId(1L);
        vat15.setName("VAT 15%");
        vat15.setRate(new BigDecimal("15"));

        zero = new Tax();
        zero.setId(2L);
        zero.setName("VAT 0% (Zero-rated)");
        zero.setRate(BigDecimal.ZERO);

        exportFp = new FiscalPosition();
        exportFp.setId(10L);
        exportFp.setName("Export (Zero-rated)");
    }

    @Test
    void resolveTax_noFiscalPosition_keepsProductTax() {
        Tax resolved = helper.resolveTax(null, vat15, null, null);
        assertThat(resolved).isSameAs(vat15);
    }

    @Test
    void resolveTax_withMap_remapsToDestination() {
        FiscalPositionTaxMap map = new FiscalPositionTaxMap();
        map.setFiscalPosition(exportFp);
        map.setSourceTax(vat15);
        map.setDestinationTax(zero);

        when(fiscalPositionTaxMapRepository.findByFiscalPositionIdAndSourceTaxId(10L, 1L))
                .thenReturn(Optional.of(map));

        Tax resolved = helper.resolveTax(null, vat15, null, exportFp);
        assertThat(resolved).isSameAs(zero);
    }

    @Test
    void resolveTax_missingMap_keepsBase() {
        when(fiscalPositionTaxMapRepository.findByFiscalPositionIdAndSourceTaxId(10L, 1L))
                .thenReturn(Optional.empty());

        Tax resolved = helper.resolveTax(null, vat15, null, exportFp);
        assertThat(resolved).isSameAs(vat15);
    }

    @Test
    void resolveTax_lineTaxId_preferredOverProduct() {
        Tax lineTax = new Tax();
        lineTax.setId(3L);
        lineTax.setName("VAT 5%");
        lineTax.setRate(new BigDecimal("5"));

        when(taxRepository.findById(3L)).thenReturn(Optional.of(lineTax));

        Tax resolved = helper.resolveTax(3L, vat15, null, null);
        assertThat(resolved).isSameAs(lineTax);
    }
}
