package com.erp.accounting;

import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
public class DeferredScheduleService {

    private final DeferredScheduleRepository repository;
    private final AccountingService accountingService;
    private final AccountRepository accountRepository;
    private final JournalRepository journalRepository;

    public DeferredScheduleService(DeferredScheduleRepository repository,
                                   AccountingService accountingService,
                                   AccountRepository accountRepository,
                                   JournalRepository journalRepository) {
        this.repository = repository;
        this.accountingService = accountingService;
        this.accountRepository = accountRepository;
        this.journalRepository = journalRepository;
    }

    @Transactional(readOnly = true)
    public List<DeferredSchedule> list() {
        return repository.findAllByOrderByIdDesc();
    }

    @Transactional
    public DeferredSchedule save(DeferredSchedule schedule) {
        schedule.setId(null);
        return repository.save(schedule);
    }

    @Transactional
    public DeferredSchedule recognize(Long id) {
        DeferredSchedule s = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Schedule not found"));
        if ("DONE".equals(s.getState())) throw new BadRequestException("Already fully recognized");
        long months = ChronoUnit.MONTHS.between(s.getStartDate(), s.getEndDate()) + 1;
        if (months <= 0) months = 1;
        BigDecimal monthly = s.getTotalAmount().divide(BigDecimal.valueOf(months), 2, RoundingMode.HALF_UP);
        BigDecimal remaining = s.getTotalAmount().subtract(s.getRecognizedAmount());
        BigDecimal amount = monthly.min(remaining);
        if (amount.signum() <= 0) {
            s.setState("DONE");
            return repository.save(s);
        }

        Account source = accountRepository.findById(s.getSourceAccountId())
                .orElseThrow(() -> new NotFoundException("Source account not found"));
        Account dest = accountRepository.findById(s.getDestAccountId())
                .orElseThrow(() -> new NotFoundException("Dest account not found"));
        Journal journal = journalRepository.findById(s.getJournalId())
                .orElseThrow(() -> new NotFoundException("Journal not found"));

        boolean revenue = "REVENUE".equals(s.getScheduleType());
        List<JournalEntryLine> lines = new ArrayList<>();
        if (revenue) {
            lines.add(accountingService.line(source, null, s.getName(), amount, BigDecimal.ZERO));
            lines.add(accountingService.line(dest, null, s.getName(), BigDecimal.ZERO, amount));
        } else {
            lines.add(accountingService.line(dest, null, s.getName(), amount, BigDecimal.ZERO));
            lines.add(accountingService.line(source, null, s.getName(), BigDecimal.ZERO, amount));
        }
        accountingService.postEntry(journal, LocalDate.now(), "Deferred: " + s.getName(), lines);

        s.setRecognizedAmount(s.getRecognizedAmount().add(amount));
        if (s.getRecognizedAmount().compareTo(s.getTotalAmount()) >= 0) s.setState("DONE");
        else s.setState("RUNNING");
        return repository.save(s);
    }
}
