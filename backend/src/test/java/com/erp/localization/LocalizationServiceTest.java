package com.erp.localization;

import com.erp.accounting.CompanySettings;
import com.erp.accounting.CompanySettingsRepository;
import com.erp.accounting.JournalEntryRepository;
import com.erp.common.BadRequestException;
import com.erp.config.FiscalPosition;
import com.erp.config.FiscalPositionRepository;
import com.erp.config.FiscalPositionTaxMap;
import com.erp.config.FiscalPositionTaxMapRepository;
import com.erp.masterdata.Currency;
import com.erp.masterdata.CurrencyRepository;
import com.erp.masterdata.Tax;
import com.erp.masterdata.TaxRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class LocalizationServiceTest {

    @Mock CompanySettingsRepository settingsRepository;
    @Mock JournalEntryRepository journalEntryRepository;
    @Mock CurrencyRepository currencyRepository;
    @Mock TaxRepository taxRepository;
    @Mock FiscalPositionRepository fiscalPositionRepository;
    @Mock FiscalPositionTaxMapRepository taxMapRepository;

    private LocalizationService service;
    private CompanySettings settings;
    private final AtomicLong ids = new AtomicLong(1);

    @BeforeEach
    void setUp() {
        service = new LocalizationService(
                settingsRepository,
                journalEntryRepository,
                currencyRepository,
                taxRepository,
                fiscalPositionRepository,
                taxMapRepository);

        settings = new CompanySettings();
        settings.setId(1L);
        settings.setFiscalLocalizationPackage("generic");
        settings.setCompanyName("YourCompany");
    }

    @Test
    void listPackages_returnsGenericAndSa() {
        List<LocalizationPackageDto> packages = service.listPackages();
        assertThat(packages).extracting(LocalizationPackageDto::code)
                .containsExactly("generic", "sa");
    }

    @Test
    void apply_blockedWhenPostedJournalEntriesExist() {
        when(journalEntryRepository.countByState("POSTED")).thenReturn(2L);

        assertThatThrownBy(() -> service.apply("sa"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Cannot change fiscal localization");

        verify(settingsRepository, never()).save(any());
    }

    @Test
    void apply_unknownCode_throwsBadRequest() {
        assertThatThrownBy(() -> service.apply("xyz"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Unknown localization package");
    }

    @Test
    void apply_generic_onlyUpdatesPackage() {
        when(journalEntryRepository.countByState("POSTED")).thenReturn(0L);
        when(settingsRepository.findAll()).thenReturn(List.of(settings));
        when(settingsRepository.save(any(CompanySettings.class))).thenAnswer(inv -> inv.getArgument(0));

        CompanySettings result = service.apply("generic");

        assertThat(result.getFiscalLocalizationPackage()).isEqualTo("generic");
        verify(currencyRepository, never()).findByCode(anyString());
        verify(taxRepository, never()).findByName(anyString());
    }

    @Test
    void apply_sa_seedsCurrencyTaxesAndFiscalPositions() {
        when(journalEntryRepository.countByState("POSTED")).thenReturn(0L);
        when(settingsRepository.findAll()).thenReturn(List.of(settings));
        when(settingsRepository.save(any(CompanySettings.class))).thenAnswer(inv -> inv.getArgument(0));

        Currency sar = new Currency();
        sar.setId(5L);
        sar.setCode("SAR");
        when(currencyRepository.findByCode("SAR")).thenReturn(Optional.of(sar));

        when(taxRepository.findByName(anyString())).thenAnswer(inv -> {
            Tax t = new Tax();
            t.setId(ids.getAndIncrement());
            t.setName(inv.getArgument(0));
            t.setRate(BigDecimal.ZERO);
            return Optional.of(t);
        });

        when(fiscalPositionRepository.findByName(anyString())).thenAnswer(inv -> {
            FiscalPosition fp = new FiscalPosition();
            fp.setId(ids.getAndIncrement());
            fp.setName(inv.getArgument(0));
            fp.setActive(true);
            return Optional.of(fp);
        });

        when(taxMapRepository.findByFiscalPositionIdAndSourceTaxId(any(), any()))
                .thenReturn(Optional.empty());
        when(taxMapRepository.save(any(FiscalPositionTaxMap.class))).thenAnswer(inv -> inv.getArgument(0));

        CompanySettings result = service.apply("sa");

        assertThat(result.getFiscalLocalizationPackage()).isEqualTo("sa");
        assertThat(result.getCountry()).isEqualTo("Saudi Arabia");
        assertThat(result.getCurrency()).isSameAs(sar);

        ArgumentCaptor<FiscalPositionTaxMap> mapCaptor = ArgumentCaptor.forClass(FiscalPositionTaxMap.class);
        verify(taxMapRepository, org.mockito.Mockito.atLeast(3)).save(mapCaptor.capture());
        assertThat(mapCaptor.getAllValues()).isNotEmpty();
    }
}
