package com.erp.localization;

import com.erp.accounting.CompanySettings;
import com.erp.accounting.CompanySettingsRepository;
import com.erp.accounting.JournalEntryRepository;
import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import com.erp.config.FiscalPosition;
import com.erp.config.FiscalPositionRepository;
import com.erp.config.FiscalPositionTaxMap;
import com.erp.config.FiscalPositionTaxMapRepository;
import com.erp.masterdata.Currency;
import com.erp.masterdata.CurrencyRepository;
import com.erp.masterdata.Tax;
import com.erp.masterdata.TaxRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class LocalizationService {

    private final CompanySettingsRepository settingsRepository;
    private final JournalEntryRepository journalEntryRepository;
    private final CurrencyRepository currencyRepository;
    private final TaxRepository taxRepository;
    private final FiscalPositionRepository fiscalPositionRepository;
    private final FiscalPositionTaxMapRepository taxMapRepository;

    public LocalizationService(CompanySettingsRepository settingsRepository,
                               JournalEntryRepository journalEntryRepository,
                               CurrencyRepository currencyRepository,
                               TaxRepository taxRepository,
                               FiscalPositionRepository fiscalPositionRepository,
                               FiscalPositionTaxMapRepository taxMapRepository) {
        this.settingsRepository = settingsRepository;
        this.journalEntryRepository = journalEntryRepository;
        this.currencyRepository = currencyRepository;
        this.taxRepository = taxRepository;
        this.fiscalPositionRepository = fiscalPositionRepository;
        this.taxMapRepository = taxMapRepository;
    }

    @Transactional(readOnly = true)
    public List<LocalizationPackageDto> listPackages() {
        return Arrays.stream(LocalizationPackage.values())
                .map(p -> new LocalizationPackageDto(p.code(), p.label()))
                .collect(Collectors.toList());
    }

    @Transactional
    public CompanySettings apply(String code) {
        LocalizationPackage pack;
        try {
            pack = LocalizationPackage.fromCode(code);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException(e.getMessage());
        }
        if (journalEntryRepository.countByState("POSTED") > 0) {
            throw new BadRequestException(
                    "Cannot change fiscal localization package after journal entries have been posted");
        }
        return switch (pack) {
            case SA -> applySaudiArabia();
            case GENERIC -> applyGeneric();
        };
    }

    private CompanySettings applySaudiArabia() {
        Currency sar = currencyRepository.findByCode("SAR").orElseGet(() -> {
            Currency c = new Currency();
            c.setCode("SAR");
            c.setName("Saudi Riyal");
            c.setSymbol("﷼");
            c.setActive(true);
            return currencyRepository.save(c);
        });

        Tax vat15 = upsertTax("VAT 15%", new BigDecimal("15"));
        Tax zero = upsertTax("VAT 0% (Zero-rated)", BigDecimal.ZERO);
        Tax exempt = upsertTax("Exempt (0%)", BigDecimal.ZERO);
        List<Tax> sources = List.of(
                vat15, zero, exempt,
                upsertTax("VAT 5%", new BigDecimal("5")),
                upsertTax("VAT 14%", new BigDecimal("14")),
                upsertTax("No Tax", BigDecimal.ZERO)
        );

        FiscalPosition domestic = upsertFiscalPosition("Domestic", "Standard domestic tax rules");
        FiscalPosition export = upsertFiscalPosition("Export (Zero-rated)", "Export / zero-rated sales");
        FiscalPosition exemptFp = upsertFiscalPosition("Exempt", "VAT-exempt supplies");

        for (Tax src : sources) {
            upsertTaxMap(domestic, src, vat15);
            upsertTaxMap(export, src, zero);
            upsertTaxMap(exemptFp, src, exempt);
        }

        CompanySettings s = settings();
        s.setFiscalLocalizationPackage(LocalizationPackage.SA.code());
        s.setCountry("Saudi Arabia");
        s.setCurrency(sar);
        s.setUpdatedAt(Instant.now());
        return settingsRepository.save(s);
    }

    private CompanySettings applyGeneric() {
        CompanySettings s = settings();
        s.setFiscalLocalizationPackage(LocalizationPackage.GENERIC.code());
        s.setUpdatedAt(Instant.now());
        return settingsRepository.save(s);
    }

    private Tax upsertTax(String name, BigDecimal rate) {
        return taxRepository.findByName(name).orElseGet(() -> {
            Tax t = new Tax();
            t.setName(name);
            t.setRate(rate);
            return taxRepository.save(t);
        });
    }

    private FiscalPosition upsertFiscalPosition(String name, String note) {
        return fiscalPositionRepository.findByName(name).orElseGet(() -> {
            FiscalPosition fp = new FiscalPosition();
            fp.setName(name);
            fp.setNote(note);
            fp.setActive(true);
            return fiscalPositionRepository.save(fp);
        });
    }

    private void upsertTaxMap(FiscalPosition fp, Tax source, Tax destination) {
        FiscalPositionTaxMap map = taxMapRepository
                .findByFiscalPositionIdAndSourceTaxId(fp.getId(), source.getId())
                .orElseGet(FiscalPositionTaxMap::new);
        map.setFiscalPosition(fp);
        map.setSourceTax(source);
        map.setDestinationTax(destination);
        taxMapRepository.save(map);
    }

    private CompanySettings settings() {
        return settingsRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new NotFoundException("Company settings not found"));
    }
}
