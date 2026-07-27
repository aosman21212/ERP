package com.erp.accounting;

import com.erp.config.FiscalPositionTaxMap;
import com.erp.config.FiscalPositionTaxMapService;
import com.erp.masterdata.Currency;
import com.erp.masterdata.CurrencyService;
import com.erp.masterdata.ExchangeRate;
import com.erp.masterdata.Product;
import com.erp.masterdata.ProductRepository;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class OdooPlanController {

    private final BankStatementService bankStatementService;
    private final BatchPaymentService batchPaymentService;
    private final DeferredScheduleService deferredScheduleService;
    private final YearEndClosingService yearEndClosingService;
    private final CurrencyService currencyService;
    private final ProductRepository productRepository;
    private final FiscalPositionTaxMapService fiscalPositionTaxMapService;

    public OdooPlanController(BankStatementService bankStatementService,
                              BatchPaymentService batchPaymentService,
                              DeferredScheduleService deferredScheduleService,
                              YearEndClosingService yearEndClosingService,
                              CurrencyService currencyService,
                              ProductRepository productRepository,
                              FiscalPositionTaxMapService fiscalPositionTaxMapService) {
        this.bankStatementService = bankStatementService;
        this.batchPaymentService = batchPaymentService;
        this.deferredScheduleService = deferredScheduleService;
        this.yearEndClosingService = yearEndClosingService;
        this.currencyService = currencyService;
        this.productRepository = productRepository;
        this.fiscalPositionTaxMapService = fiscalPositionTaxMapService;
    }

    // Bank
    @GetMapping("/bank-statements")
    public List<BankStatement> listStatements() { return bankStatementService.list(); }

    @PostMapping("/bank-statements")
    public BankStatement createStatement(@RequestBody BankStatement stmt) {
        return bankStatementService.create(stmt);
    }

    @PostMapping("/bank-statements/import")
    public BankStatement importStatement(@RequestBody Map<String, Object> body) {
        return bankStatementService.importCsv(
                ((Number) body.get("journalId")).longValue(),
                (String) body.get("name"),
                LocalDate.parse((String) body.get("statementDate")),
                body.get("balanceStart") != null ? new BigDecimal(body.get("balanceStart").toString()) : BigDecimal.ZERO,
                (String) body.get("csv"));
    }

    @PostMapping("/bank-statements/lines/{lineId}/reconcile")
    public BankStatementLine reconcile(@PathVariable Long lineId, @RequestBody Map<String, Long> body) {
        return bankStatementService.reconcileLine(lineId, body.get("journalEntryLineId"));
    }

    @GetMapping("/bank-statements/lines/{lineId}/suggestions")
    public List<JournalEntryLine> suggest(@PathVariable Long lineId) {
        return bankStatementService.suggestMatches(lineId);
    }

    // Batch payments
    @GetMapping("/batch-payments")
    public List<BatchPayment> listBatches() { return batchPaymentService.list(); }

    @PostMapping("/batch-payments")
    public BatchPayment createBatch(@RequestBody BatchPayment batch) { return batchPaymentService.save(batch); }

    @PostMapping("/batch-payments/{id}/confirm")
    public BatchPayment confirmBatch(@PathVariable Long id) { return batchPaymentService.confirm(id); }

    // Deferred
    @GetMapping("/deferred-schedules")
    public List<DeferredSchedule> listDeferred() { return deferredScheduleService.list(); }

    @PostMapping("/deferred-schedules")
    public DeferredSchedule createDeferred(@RequestBody DeferredSchedule s) { return deferredScheduleService.save(s); }

    @PostMapping("/deferred-schedules/{id}/recognize")
    public DeferredSchedule recognize(@PathVariable Long id) { return deferredScheduleService.recognize(id); }

    // Year-end
    @GetMapping("/year-end-closings")
    public List<FiscalYearClosing> listClosings() { return yearEndClosingService.list(); }

    @PostMapping("/year-end-closings")
    public FiscalYearClosing close(@RequestBody Map<String, Object> body) {
        return yearEndClosingService.close(
                LocalDate.parse((String) body.get("fiscalYearEnd")),
                ((Number) body.get("journalId")).longValue());
    }

    // Currencies
    @GetMapping("/currencies")
    public List<Currency> currencies() { return currencyService.list(); }

    @GetMapping("/exchange-rates")
    public List<ExchangeRate> exchangeRates() { return currencyService.listRates(); }

    @PostMapping("/exchange-rates")
    public ExchangeRate saveRate(@RequestBody ExchangeRate rate) { return currencyService.saveRate(rate); }

    // Inventory
    @GetMapping("/inventory/products")
    public List<Product> inventoryProducts() { return productRepository.findAll(); }

    @PutMapping("/inventory/products/{id}/qty")
    public Product setQty(@PathVariable Long id, @RequestBody Map<String, BigDecimal> body) {
        Product p = productRepository.findById(id)
                .orElseThrow(() -> new com.erp.common.NotFoundException("Product not found"));
        p.setQtyOnHand(body.getOrDefault("qtyOnHand", BigDecimal.ZERO));
        return productRepository.save(p);
    }

    // Fiscal position tax maps
    @GetMapping("/config/fiscal-position-tax-maps")
    public List<FiscalPositionTaxMap> listFpTaxMaps() { return fiscalPositionTaxMapService.list(); }

    @PostMapping("/config/fiscal-position-tax-maps")
    public FiscalPositionTaxMap saveFpTaxMap(@RequestBody FiscalPositionTaxMap map) {
        return fiscalPositionTaxMapService.save(map);
    }

    @DeleteMapping("/config/fiscal-position-tax-maps/{id}")
    public void deleteFpTaxMap(@PathVariable Long id) { fiscalPositionTaxMapService.delete(id); }
}
