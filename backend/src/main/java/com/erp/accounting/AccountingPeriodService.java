package com.erp.accounting;

import com.erp.audit.AuditService;
import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

@Service
public class AccountingPeriodService {

    private final AccountingPeriodRepository repository;
    private final AuditService auditService;

    public AccountingPeriodService(AccountingPeriodRepository repository, AuditService auditService) {
        this.repository = repository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<AccountingPeriod> list() {
        return repository.findAllByOrderByDateFromAsc();
    }

    /** Ensure 12 monthly periods for calendar year of reference date. */
    @Transactional
    public List<AccountingPeriod> ensureYear(int year) {
        List<AccountingPeriod> created = new ArrayList<>();
        for (int m = 1; m <= 12; m++) {
            YearMonth ym = YearMonth.of(year, m);
            LocalDate from = ym.atDay(1);
            LocalDate to = ym.atEndOfMonth();
            if (repository.findAllByOrderByDateFromAsc().stream()
                    .anyMatch(p -> p.getDateFrom().equals(from) && p.getDateTo().equals(to))) {
                continue;
            }
            AccountingPeriod p = new AccountingPeriod();
            p.setName(ym.getMonth().name() + " " + year);
            p.setDateFrom(from);
            p.setDateTo(to);
            p.setState("OPEN");
            created.add(repository.save(p));
        }
        return list();
    }

    @Transactional
    public AccountingPeriod close(Long id) {
        AccountingPeriod p = find(id);
        if ("CLOSED".equals(p.getState())) {
            throw new BadRequestException("Period already closed");
        }
        p.setState("CLOSED");
        AccountingPeriod saved = repository.save(p);
        auditService.log("AccountingPeriod", String.valueOf(id), "CLOSE", p.getName());
        return saved;
    }

    @Transactional
    public AccountingPeriod reopen(Long id) {
        AccountingPeriod p = find(id);
        if ("OPEN".equals(p.getState())) {
            throw new BadRequestException("Period already open");
        }
        p.setState("OPEN");
        AccountingPeriod saved = repository.save(p);
        auditService.log("AccountingPeriod", String.valueOf(id), "REOPEN", p.getName());
        return saved;
    }

    @Transactional(readOnly = true)
    public void assertDateOpen(LocalDate entryDate) {
        if (entryDate == null) return;
        repository.findFirstByStateAndDateFromLessThanEqualAndDateToGreaterThanEqual(
                "CLOSED", entryDate, entryDate
        ).ifPresent(p -> {
            throw new BadRequestException("Cannot post: accounting period closed: " + p.getName());
        });
    }

    private AccountingPeriod find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Accounting period not found: " + id));
    }
}
