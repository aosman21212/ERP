package com.erp.sales;

import com.erp.accounting.dto.PayRequest;
import com.erp.common.list.ListQueryParser;
import com.erp.common.list.ListQueryRequest;
import com.erp.common.list.ListQuerySupport;
import com.erp.documents.DocumentPdfService;
import com.erp.sales.dto.CustomerInvoiceDto;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customer-invoices")
public class CustomerInvoiceController {

    private final SalesService service;
    private final ListQueryParser listQueryParser;
    private final DocumentPdfService documentPdfService;

    public CustomerInvoiceController(SalesService service,
                                     ListQueryParser listQueryParser,
                                     DocumentPdfService documentPdfService) {
        this.service = service;
        this.listQueryParser = listQueryParser;
        this.documentPdfService = documentPdfService;
    }

    @GetMapping
    public Object list(
            @RequestParam(required = false, defaultValue = "INVOICE") String documentType,
            ListQueryRequest queryRequest) {
        var query = queryRequest.toParams(listQueryParser);
        if (ListQuerySupport.hasQuery(query)) {
            return service.listInvoices(query, documentType);
        }
        return service.listInvoices(documentType);
    }

    @GetMapping("/{id}")
    public CustomerInvoiceDto get(@PathVariable Long id) {
        return service.getInvoice(id);
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> pdf(@PathVariable Long id) {
        return documentPdfService.customerInvoicePdf(id);
    }

    @PostMapping
    public CustomerInvoiceDto create(@RequestBody CustomerInvoiceDto dto) {
        if ("CREDIT_NOTE".equalsIgnoreCase(dto.documentType())) {
            return service.createCreditNote(dto);
        }
        return service.createInvoice(dto);
    }

    @PutMapping("/{id}")
    public CustomerInvoiceDto update(@PathVariable Long id, @RequestBody CustomerInvoiceDto dto) {
        return service.updateDraftInvoice(id, dto);
    }

    @PostMapping("/{id}/post")
    public CustomerInvoiceDto post(@PathVariable Long id) {
        return service.postInvoice(id);
    }

    /** Odoo "Confirm" on customer invoice / credit note = post to accounting */
    @PostMapping("/{id}/confirm")
    public CustomerInvoiceDto confirm(@PathVariable Long id) {
        return service.postInvoice(id);
    }

    @PostMapping("/{id}/pay")
    public CustomerInvoiceDto pay(@PathVariable Long id,
                                  @RequestBody(required = false) PayRequest request) {
        return service.payInvoice(id, request);
    }

    @PostMapping("/{id}/credit-note")
    public CustomerInvoiceDto createCreditNote(@PathVariable Long id) {
        return service.createCreditNoteFromInvoice(id);
    }

    @PostMapping("/{id}/refund")
    public CustomerInvoiceDto refund(@PathVariable Long id,
                                     @RequestBody(required = false) PayRequest request) {
        return service.refundCreditNote(id, request);
    }

    @PostMapping("/{id}/cancel")
    public CustomerInvoiceDto cancel(@PathVariable Long id) {
        return service.cancelInvoice(id);
    }

    @PostMapping("/{id}/reset-to-draft")
    public CustomerInvoiceDto resetToDraft(@PathVariable Long id) {
        return service.resetInvoiceToDraft(id);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.deleteDraftInvoice(id);
    }
}
