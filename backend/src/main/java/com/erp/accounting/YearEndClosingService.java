package com.erp.accounting;

import com.erp.accounting.dto.FinancialReportDto;
import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
public class YearEndClosingService {

    private final FiscalYearClosingRepository repository;
    private final AccountingReportService reportService;
    private final AccountingService accountingService;
    private final JournalRepository journalRepository;

    public YearEndClosingService(FiscalYearClosingRepository repository,
                                 AccountingReportService reportService,
                                 AccountingService accountingService,
                                 JournalRepository journalRepository) {
        this.repository = repository;
        this.reportService = reportService;
        this.accountingService = accountingService;
        this.journalRepository = journalRepository;
    }

    @Transactional(readOnly = true)
    public List<FiscalYearClosing> list() {
        return repository.findAll();
    }

    @Transactional
    public FiscalYearClosing close(LocalDate fiscalYearEnd, Long journalId) {
        FinancialReportDto pl = reportService.profitAndLoss();
        BigDecimal net = pl.total();
        if (net.signum() == 0) throw new BadRequestException("Nothing to close — P&L is zero");

        Journal journal = journalRepository.findById(journalId)
                .orElseThrow(() -> new NotFoundException("Journal not found"));
        Account earnings = accountingService.account("999998");
        Account capital = accountingService.account("301000");

        List<JournalEntryLine> lines = new ArrayList<>();
        if (net.signum() > 0) {
            lines.add(accountingService.line(earnings, null, "Year-end close", net, BigDecimal.ZERO));
            lines.add(accountingService.line(capital, null, "Year-end close", BigDecimal.ZERO, net));
        } else {
            BigDecimal loss = net.negate();
            lines.add(accountingService.line(capital, null, "Year-end close", loss, BigDecimal.ZERO));
            lines.add(accountingService.line(earnings, null, "Year-end close", BigDecimal.ZERO, loss));
        }

        JournalEntry entry = accountingService.postEntry(
                journal, fiscalYearEnd, "Closing " + fiscalYearEnd.getYear(), lines);

        FiscalYearClosing closing = new FiscalYearClosing();
        closing.setFiscalYearEnd(fiscalYearEnd);
        closing.setJournalId(journalId);
        closing.setEntryId(entry.getId());
        closing.setClosedAt(Instant.now());
        closing.setState("CLOSED");
        return repository.save(closing);
    }
}
