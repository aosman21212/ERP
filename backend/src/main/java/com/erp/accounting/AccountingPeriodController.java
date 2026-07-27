package com.erp.accounting;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/accounting-periods")
public class AccountingPeriodController {

    private final AccountingPeriodService service;

    public AccountingPeriodController(AccountingPeriodService service) {
        this.service = service;
    }

    @GetMapping
    public List<AccountingPeriod> list() {
        return service.list();
    }

    @PostMapping("/ensure-year/{year}")
    public List<AccountingPeriod> ensureYear(@PathVariable int year) {
        return service.ensureYear(year);
    }

    @PostMapping("/{id}/close")
    public AccountingPeriod close(@PathVariable Long id) {
        return service.close(id);
    }

    @PostMapping("/{id}/reopen")
    public AccountingPeriod reopen(@PathVariable Long id) {
        return service.reopen(id);
    }
}
