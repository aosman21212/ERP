package com.erp.accounting;

import com.erp.common.list.ListQueryParser;
import com.erp.common.list.ListQueryRequest;
import com.erp.common.list.ListQuerySupport;
import com.erp.accounting.dto.JournalEntryDto;
import com.erp.accounting.dto.PaymentDto;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AccountingController {

    private final AccountingService service;
    private final ListQueryParser listQueryParser;

    public AccountingController(AccountingService service, ListQueryParser listQueryParser) {
        this.service = service;
        this.listQueryParser = listQueryParser;
    }

    @GetMapping("/journal-entries")
    public Object listEntries(ListQueryRequest queryRequest) {
        var query = queryRequest.toParams(listQueryParser);
        if (ListQuerySupport.hasQuery(query)) {
            return service.listEntries(query);
        }
        return service.listEntries();
    }

    @GetMapping("/journal-entries/{id}")
    public JournalEntryDto getEntry(@PathVariable Long id) {
        return service.getEntry(id);
    }

    @GetMapping("/payments")
    public Object listPayments(ListQueryRequest queryRequest) {
        var query = queryRequest.toParams(listQueryParser);
        if (ListQuerySupport.hasQuery(query)) {
            return service.listPayments(query);
        }
        return service.listPayments();
    }

    @GetMapping("/payments/{id}")
    public PaymentDto getPayment(@PathVariable Long id) {
        return service.getPayment(id);
    }

    @PostMapping("/payments")
    public PaymentDto createPayment(@RequestBody PaymentDto dto) {
        return service.createPayment(dto);
    }

    @PutMapping("/payments/{id}")
    public PaymentDto updatePayment(@PathVariable Long id, @RequestBody PaymentDto dto) {
        return service.updateDraftPayment(id, dto);
    }

    @PostMapping("/payments/{id}/confirm")
    public PaymentDto confirmPayment(@PathVariable Long id) {
        return service.confirmPayment(id);
    }

    @DeleteMapping("/payments/{id}")
    public void deletePayment(@PathVariable Long id) {
        service.deleteDraftPayment(id);
    }
}
