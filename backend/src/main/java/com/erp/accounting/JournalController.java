package com.erp.accounting;

import com.erp.common.NotFoundException;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/journals")
public class JournalController {

    private final JournalRepository repository;
    private final AccountingExtendedService extendedService;

    public JournalController(JournalRepository repository, AccountingExtendedService extendedService) {
        this.repository = repository;
        this.extendedService = extendedService;
    }

    @GetMapping
    public List<Journal> list() {
        return extendedService.listJournals();
    }

    @PostMapping
    public Journal create(@RequestBody Journal journal) {
        journal.setId(null);
        return extendedService.saveJournal(journal);
    }

    @PutMapping("/{id}")
    public Journal update(@PathVariable Long id, @RequestBody Journal journal) {
        Journal existing = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Journal not found: " + id));
        existing.setCode(journal.getCode());
        existing.setName(journal.getName());
        existing.setType(journal.getType());
        existing.setDefaultAccount(journal.getDefaultAccount());
        return extendedService.saveJournal(existing);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        extendedService.deleteJournal(id);
    }
}
