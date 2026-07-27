package com.erp.accounting;

import com.erp.config.ConfigService;
import com.erp.config.FiscalPosition;
import com.erp.config.FiscalPositionTaxMap;
import com.erp.config.FiscalPositionTaxMapRepository;
import com.erp.config.PaymentTerm;
import com.erp.masterdata.Tax;
import com.erp.masterdata.TaxRepository;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

/** Shared Odoo-style tax, payment term, and analytic helpers for sales/purchase documents. */
@Component
public class DocumentAccountingHelper {

    private final TaxRepository taxRepository;
    private final FiscalPositionTaxMapRepository fiscalPositionTaxMapRepository;
    private final ConfigService configService;
    private final AnalyticLineRepository analyticLineRepository;
    private final AnalyticAccountRepository analyticAccountRepository;

    public DocumentAccountingHelper(TaxRepository taxRepository,
                                    FiscalPositionTaxMapRepository fiscalPositionTaxMapRepository,
                                    ConfigService configService,
                                    AnalyticLineRepository analyticLineRepository,
                                    AnalyticAccountRepository analyticAccountRepository) {
        this.taxRepository = taxRepository;
        this.fiscalPositionTaxMapRepository = fiscalPositionTaxMapRepository;
        this.configService = configService;
        this.analyticLineRepository = analyticLineRepository;
        this.analyticAccountRepository = analyticAccountRepository;
    }

    public LocalDate computeDueDate(LocalDate docDate, PaymentTerm term, LocalDate manualDueDate) {
        if (manualDueDate != null) return manualDueDate;
        if (term == null || docDate == null) return docDate;
        return docDate.plusDays(term.getDays());
    }

    public Tax resolveTax(Long lineTaxId, Tax productTax, Account account, FiscalPosition fiscalPosition) {
        Tax base = null;
        if (lineTaxId != null) {
            base = taxRepository.findById(lineTaxId).orElse(null);
        }
        if (base == null && productTax != null) {
            base = productTax;
        }
        if (base == null && account != null && account.getDefaultTaxId() != null) {
            base = taxRepository.findById(account.getDefaultTaxId()).orElse(null);
        }
        if (base == null || fiscalPosition == null) return base;
        return fiscalPositionTaxMapRepository
                .findByFiscalPositionIdAndSourceTaxId(fiscalPosition.getId(), base.getId())
                .map(FiscalPositionTaxMap::getDestinationTax)
                .orElse(base);
    }

    public void postAnalyticForEntry(JournalEntry entry, AnalyticAccount headerAnalytic) {
        if (entry == null || entry.getLines() == null) return;
        List<com.erp.config.AnalyticDistributionModel> models = configService.listAnalyticDistributionModels();
        for (JournalEntryLine jeLine : entry.getLines()) {
            BigDecimal amount = jeLine.getDebit().subtract(jeLine.getCredit()).abs();
            if (amount.signum() == 0) continue;

            AnalyticAccount analytic = headerAnalytic;
            if (analytic == null && !models.isEmpty() && models.get(0).getAnalyticAccount() != null) {
                analytic = models.get(0).getAnalyticAccount();
            }
            if (analytic == null) continue;

            AnalyticLine al = new AnalyticLine();
            al.setJournalEntryLineId(jeLine.getId());
            al.setAnalyticAccount(analyticAccountRepository.findById(analytic.getId()).orElse(analytic));
            al.setAmount(amount);
            analyticLineRepository.save(al);

            if (!models.isEmpty() && models.size() > 1) {
                for (int i = 1; i < models.size(); i++) {
                    com.erp.config.AnalyticDistributionModel m = models.get(i);
                    if (m.getAnalyticAccount() == null) continue;
                    BigDecimal split = amount.multiply(m.getPercent())
                            .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                    if (split.signum() == 0) continue;
                    AnalyticLine splitLine = new AnalyticLine();
                    splitLine.setJournalEntryLineId(jeLine.getId());
                    splitLine.setAnalyticAccount(m.getAnalyticAccount());
                    splitLine.setAmount(split);
                    analyticLineRepository.save(splitLine);
                }
            }
        }
    }
}
