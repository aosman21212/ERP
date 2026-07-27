package com.erp.purchase;

import com.erp.accounting.dto.PayRequest;
import com.erp.common.list.ListQueryParser;
import com.erp.common.list.ListQueryRequest;
import com.erp.common.list.ListQuerySupport;
import com.erp.documents.DocumentPdfService;
import com.erp.purchase.dto.VendorBillDto;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/vendor-bills")
public class VendorBillController {

    private final PurchaseService service;
    private final ListQueryParser listQueryParser;
    private final DocumentPdfService documentPdfService;

    public VendorBillController(PurchaseService service,
                                ListQueryParser listQueryParser,
                                DocumentPdfService documentPdfService) {
        this.service = service;
        this.listQueryParser = listQueryParser;
        this.documentPdfService = documentPdfService;
    }

    @GetMapping
    public Object list(
            @RequestParam(required = false, defaultValue = "BILL") String documentType,
            ListQueryRequest queryRequest) {
        var query = queryRequest.toParams(listQueryParser);
        if (ListQuerySupport.hasQuery(query)) {
            return service.listBills(query, documentType);
        }
        return service.listBills(documentType);
    }

    @GetMapping("/{id}")
    public VendorBillDto get(@PathVariable Long id) {
        return service.getBill(id);
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> pdf(@PathVariable Long id) {
        return documentPdfService.vendorBillPdf(id);
    }

    @PostMapping
    public VendorBillDto create(@RequestBody VendorBillDto dto) {
        if ("CREDIT_NOTE".equalsIgnoreCase(dto.documentType())) {
            return service.createCreditNote(dto);
        }
        return service.createBill(dto);
    }

    @PutMapping("/{id}")
    public VendorBillDto update(@PathVariable Long id, @RequestBody VendorBillDto dto) {
        return service.updateDraftBill(id, dto);
    }

    @PostMapping("/{id}/post")
    public VendorBillDto post(@PathVariable Long id) {
        return service.postBill(id);
    }

    /** Odoo "Confirm" on vendor bill / credit note = post to accounting */
    @PostMapping("/{id}/confirm")
    public VendorBillDto confirm(@PathVariable Long id) {
        return service.postBill(id);
    }

    @PostMapping("/{id}/pay")
    public VendorBillDto pay(@PathVariable Long id,
                             @RequestBody(required = false) PayRequest request) {
        return service.payBill(id, request);
    }

    @PostMapping("/{id}/credit-note")
    public VendorBillDto createCreditNote(@PathVariable Long id) {
        return service.createCreditNoteFromBill(id);
    }

    @PostMapping("/{id}/refund")
    public VendorBillDto refund(@PathVariable Long id,
                                @RequestBody(required = false) PayRequest request) {
        return service.refundCreditNote(id, request);
    }

    @PostMapping("/{id}/cancel")
    public VendorBillDto cancel(@PathVariable Long id) {
        return service.cancelBill(id);
    }

    @PostMapping("/{id}/reset-to-draft")
    public VendorBillDto resetToDraft(@PathVariable Long id) {
        return service.resetBillToDraft(id);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        service.deleteDraftBill(id);
    }
}
