package com.erp.purchase;

import com.erp.accounting.Account;
import com.erp.accounting.AccountingService;
import com.erp.accounting.JournalEntry;
import com.erp.accounting.JournalEntryLine;
import com.erp.accounting.dto.PayRequest;
import com.erp.accounting.dto.PaymentDto;
import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import com.erp.common.list.ListQueryParams;
import com.erp.common.list.ListQueryService;
import com.erp.common.list.ListResult;
import com.erp.accounting.DocumentAccountingHelper;
import com.erp.config.FiscalPosition;
import com.erp.config.FiscalPositionRepository;
import com.erp.config.PaymentTerm;
import com.erp.config.PaymentTermRepository;
import com.erp.masterdata.CurrencyRepository;
import com.erp.masterdata.*;
import com.erp.purchase.dto.PurchaseLineDto;
import com.erp.purchase.dto.PurchaseOrderDto;
import com.erp.purchase.dto.VendorBillDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class PurchaseService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final PurchaseOrderRepository orderRepository;
    private final VendorBillRepository billRepository;
    private final PartnerRepository partnerRepository;
    private final ProductRepository productRepository;
    private final FiscalPositionRepository fiscalPositionRepository;
    private final PaymentTermRepository paymentTermRepository;
    private final CurrencyRepository currencyRepository;
    private final AccountingService accountingService;
    private final DocumentAccountingHelper documentHelper;
    private final ListQueryService listQueryService;

    public PurchaseService(PurchaseOrderRepository orderRepository,
                           VendorBillRepository billRepository,
                           PartnerRepository partnerRepository,
                           ProductRepository productRepository,
                           FiscalPositionRepository fiscalPositionRepository,
                           PaymentTermRepository paymentTermRepository,
                           CurrencyRepository currencyRepository,
                           AccountingService accountingService,
                           DocumentAccountingHelper documentHelper,
                           ListQueryService listQueryService) {
        this.orderRepository = orderRepository;
        this.billRepository = billRepository;
        this.partnerRepository = partnerRepository;
        this.productRepository = productRepository;
        this.fiscalPositionRepository = fiscalPositionRepository;
        this.paymentTermRepository = paymentTermRepository;
        this.currencyRepository = currencyRepository;
        this.accountingService = accountingService;
        this.documentHelper = documentHelper;
        this.listQueryService = listQueryService;
    }

    // ---------- Orders ----------

    @Transactional(readOnly = true)
    public List<PurchaseOrderDto> listOrders() {
        return orderRepository.findAllByOrderByIdDesc().stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ListResult<PurchaseOrderDto> listOrders(ListQueryParams query) {
        return listQueryService.query("PurchaseOrder", orderRepository, query, this::toDto);
    }

    @Transactional(readOnly = true)
    public PurchaseOrderDto getOrder(Long id) {
        return toDto(findOrder(id));
    }

    @Transactional
    public PurchaseOrderDto createOrder(PurchaseOrderDto dto) {
        PurchaseOrder order = new PurchaseOrder();
        order.setPartner(resolvePartner(dto.partnerId()));
        order.setOrderDate(dto.orderDate() == null ? LocalDate.now() : dto.orderDate());
        order.setState("DRAFT");
        applyLines(order, dto.lines());
        computeTotals(order);
        PurchaseOrder saved = orderRepository.save(order);
        saved.setName("PO" + String.format("%05d", saved.getId()));
        return toDto(orderRepository.save(saved));
    }

    @Transactional
    public PurchaseOrderDto updateOrder(Long id, PurchaseOrderDto dto) {
        PurchaseOrder order = findOrder(id);
        if (!"DRAFT".equals(order.getState())) {
            throw new BadRequestException("Only draft orders can be edited");
        }
        order.setPartner(resolvePartner(dto.partnerId()));
        if (dto.orderDate() != null) order.setOrderDate(dto.orderDate());
        order.getLines().clear();
        applyLines(order, dto.lines());
        computeTotals(order);
        order.setUpdatedAt(Instant.now());
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public PurchaseOrderDto confirmOrder(Long id) {
        PurchaseOrder order = findOrder(id);
        if (!"DRAFT".equals(order.getState())) {
            throw new BadRequestException("Only draft orders can be confirmed");
        }
        order.setState("CONFIRMED");
        order.setUpdatedAt(Instant.now());
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public PurchaseOrderDto cancelOrder(Long id) {
        PurchaseOrder order = findOrder(id);
        order.setState("CANCELLED");
        order.setUpdatedAt(Instant.now());
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public void deleteOrder(Long id) {
        PurchaseOrder order = findOrder(id);
        if (!"DRAFT".equals(order.getState()) && !"CANCELLED".equals(order.getState())) {
            throw new BadRequestException("Only draft or cancelled orders can be deleted");
        }
        orderRepository.delete(order);
    }

    @Transactional
    public void deleteDraftBill(Long id) {
        VendorBill bill = findBill(id);
        if (!"DRAFT".equals(bill.getState()) && !"CANCELLED".equals(bill.getState())) {
            throw new BadRequestException("Only draft or cancelled bills can be deleted");
        }
        if (bill.getJournalEntry() != null) {
            unlinkAndDeleteJournalEntry(bill);
        }
        billRepository.delete(bill);
    }

    // ---------- Bills ----------

    @Transactional
    public VendorBillDto createBillFromOrder(Long orderId) {
        PurchaseOrder order = findOrder(orderId);
        if (!"CONFIRMED".equals(order.getState()) && !"DONE".equals(order.getState())) {
            throw new BadRequestException("Order must be confirmed before billing");
        }
        VendorBill bill = new VendorBill();
        bill.setDocumentType("BILL");
        bill.setPurchaseOrder(order);
        bill.setPartner(order.getPartner());
        bill.setBillDate(LocalDate.now());
        bill.setState("DRAFT");
        for (PurchaseOrderLine ol : order.getLines()) {
            VendorBillLine bl = new VendorBillLine();
            bl.setProduct(ol.getProduct());
            bl.setDescription(ol.getDescription());
            bl.setQuantity(ol.getQuantity());
            bl.setUnitPrice(ol.getUnitPrice());
            bl.setTax(ol.getTax());
            bl.setSubtotal(ol.getSubtotal());
            bl.setAccount(accountingService.account(AccountingService.ACC_EXPENSE));
            bill.addLine(bl);
        }
        computeBillTotals(bill);
        VendorBill saved = billRepository.save(bill);
        saved.setName("BILL" + String.format("%05d", saved.getId()));
        order.setState("DONE");
        orderRepository.save(order);
        return toDto(billRepository.save(saved));
    }

    @Transactional
    public VendorBillDto createBill(VendorBillDto dto) {
        if (dto.partnerId() == null) throw new BadRequestException("Vendor is required");
        VendorBill bill = new VendorBill();
        bill.setDocumentType("BILL");
        bill.setPartner(resolvePartner(dto.partnerId()));
        bill.setBillDate(dto.billDate() != null ? dto.billDate() : LocalDate.now());
        applyDocumentTerms(bill, dto.paymentTermId(), dto.dueDate(), dto.currencyId());
        bill.setNarration(dto.narration());
        applyOtherInfo(bill, dto);
        bill.setState("DRAFT");
        applyBillLines(bill, dto.lines());
        computeBillTotals(bill);
        VendorBill saved = billRepository.save(bill);
        saved.setName("BILL" + String.format("%05d", saved.getId()));
        return toDto(billRepository.save(saved));
    }

    @Transactional
    public VendorBillDto updateDraftBill(Long id, VendorBillDto dto) {
        VendorBill bill = findBill(id);
        if (!"DRAFT".equals(bill.getState())) {
            throw new BadRequestException("Only draft bills can be edited");
        }
        if (dto.partnerId() != null) bill.setPartner(resolvePartner(dto.partnerId()));
        if (dto.billDate() != null) bill.setBillDate(dto.billDate());
        applyDocumentTerms(bill, dto.paymentTermId(), dto.dueDate(), dto.currencyId());
        bill.setNarration(dto.narration());
        applyOtherInfo(bill, dto);
        if (dto.lines() != null) {
            bill.getLines().clear();
            applyBillLines(bill, dto.lines());
            computeBillTotals(bill);
        }
        return toDto(billRepository.save(bill));
    }

    private void applyOtherInfo(VendorBill bill, VendorBillDto dto) {
        if (dto.vendorReference() != null) bill.setVendorReference(dto.vendorReference());
        if (dto.recipientBank() != null) bill.setRecipientBank(dto.recipientBank());
        if (dto.paymentReference() != null) bill.setPaymentReference(dto.paymentReference());
        if (dto.deliveryDate() != null) bill.setDeliveryDate(dto.deliveryDate());
        if (dto.companyName() != null) bill.setCompanyName(dto.companyName());
        if (dto.paymentMethod() != null) bill.setPaymentMethod(dto.paymentMethod());
        if (dto.autoPost() != null) bill.setAutoPost(dto.autoPost());
        if (dto.reviewed() != null) bill.setReviewed(dto.reviewed());
        if (dto.fiscalPositionId() != null) {
            FiscalPosition fp = fiscalPositionRepository.findById(dto.fiscalPositionId())
                    .orElseThrow(() -> new NotFoundException("Fiscal position not found"));
            bill.setFiscalPosition(fp);
        } else if (bill.getFiscalPosition() == null && bill.getPartner() != null
                && bill.getPartner().getFiscalPosition() != null) {
            bill.setFiscalPosition(bill.getPartner().getFiscalPosition());
        }
    }

    private void applyDocumentTerms(VendorBill bill, Long paymentTermId,
                                    LocalDate manualDueDate, Long currencyId) {
        PaymentTerm term = null;
        if (paymentTermId != null) {
            term = paymentTermRepository.findById(paymentTermId)
                    .orElseThrow(() -> new NotFoundException("Payment term not found"));
        } else if (bill.getPartner() != null && bill.getPartner().getPurchasePaymentTerm() != null) {
            term = bill.getPartner().getPurchasePaymentTerm();
        }
        bill.setPaymentTerm(term);
        bill.setDueDate(documentHelper.computeDueDate(bill.getBillDate(), term, manualDueDate));
        if (currencyId != null) {
            bill.setCurrency(currencyRepository.findById(currencyId)
                    .orElseThrow(() -> new NotFoundException("Currency not found")));
        } else if (bill.getCurrency() == null) {
            currencyRepository.findByCode("USD").ifPresent(bill::setCurrency);
        }
    }

    private void applyBillLines(VendorBill bill, List<PurchaseLineDto> lineDtos) {
        if (lineDtos == null) return;
        Account defaultExpense = accountingService.account(AccountingService.ACC_EXPENSE);
        for (PurchaseLineDto ld : lineDtos) {
            VendorBillLine line = new VendorBillLine();
            Product product = ld.productId() != null
                    ? productRepository.findById(ld.productId())
                        .orElseThrow(() -> new NotFoundException("Product not found: " + ld.productId()))
                    : null;
            line.setProduct(product);
            line.setDescription(ld.description() != null ? ld.description()
                    : (product != null ? product.getName() : null));
            line.setQuantity(ld.quantity() != null ? ld.quantity() : BigDecimal.ONE);
            BigDecimal price = ld.unitPrice() != null ? ld.unitPrice()
                    : (product != null ? product.getCostPrice() : BigDecimal.ZERO);
            line.setUnitPrice(price);
            Account account = ld.accountId() != null
                    ? accountingService.accountById(ld.accountId())
                    : defaultExpense;
            line.setTax(documentHelper.resolveTax(
                    ld.taxId(), product != null ? product.getTax() : null,
                    account, bill.getFiscalPosition()));
            line.setAccount(account);
            line.setSubtotal(line.getQuantity().multiply(line.getUnitPrice()).setScale(2, RoundingMode.HALF_UP));
            bill.addLine(line);
        }
    }

    @Transactional(readOnly = true)
    public List<VendorBillDto> listBills(String documentType) {
        String type = documentType == null || documentType.isBlank() ? "BILL" : documentType;
        if ("ALL".equalsIgnoreCase(type)) {
            return billRepository.findAllByOrderByIdDesc().stream()
                    .map(this::toDto).collect(Collectors.toList());
        }
        return billRepository.findByDocumentTypeOrderByIdDesc(type).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ListResult<VendorBillDto> listBills(ListQueryParams query, String documentType) {
        List<VendorBillDto> all = listBills(documentType);
        return listQueryService.filterDtos(
                all,
                query,
                List.of("name", "partnerName", "billDate", "state", "amountTotal")
        );
    }

    @Transactional(readOnly = true)
    public VendorBillDto getBill(Long id) {
        return toDto(findBill(id));
    }

    /** Create a draft vendor credit note that reverses a posted/paid vendor bill. */
    @Transactional
    public VendorBillDto createCreditNoteFromBill(Long billId) {
        VendorBill source = findBill(billId);
        if (!"BILL".equals(source.getDocumentType())) {
            throw new BadRequestException("Can only create a credit note from a vendor bill");
        }
        if (!"POSTED".equals(source.getState()) && !"PAID".equals(source.getState())) {
            throw new BadRequestException("Bill must be posted or paid before creating a credit note");
        }

        VendorBill cn = new VendorBill();
        cn.setDocumentType("CREDIT_NOTE");
        cn.setReversedBill(source);
        cn.setPartner(source.getPartner());
        cn.setBillDate(LocalDate.now());
        cn.setDueDate(LocalDate.now());
        cn.setNarration("Credit note for " + source.getName());
        cn.setState("DRAFT");
        cn.setVendorReference(source.getVendorReference());
        cn.setCompanyName(source.getCompanyName());
        cn.setFiscalPosition(source.getFiscalPosition());
        cn.setPaymentMethod(source.getPaymentMethod());

        for (VendorBillLine src : source.getLines()) {
            VendorBillLine line = new VendorBillLine();
            line.setProduct(src.getProduct());
            line.setDescription(src.getDescription());
            line.setQuantity(src.getQuantity());
            line.setUnitPrice(src.getUnitPrice());
            line.setTax(src.getTax());
            line.setSubtotal(src.getSubtotal());
            line.setAccount(src.getAccount() != null
                    ? src.getAccount()
                    : accountingService.account(AccountingService.ACC_EXPENSE));
            cn.addLine(line);
        }
        computeBillTotals(cn);
        VendorBill saved = billRepository.save(cn);
        saved.setName("VCN" + String.format("%05d", saved.getId()));
        return toDto(billRepository.save(saved));
    }

    /** Standalone draft vendor credit note. */
    @Transactional
    public VendorBillDto createCreditNote(VendorBillDto dto) {
        if (dto.partnerId() == null) throw new BadRequestException("Vendor is required");
        VendorBill cn = new VendorBill();
        cn.setDocumentType("CREDIT_NOTE");
        cn.setPartner(resolvePartner(dto.partnerId()));
        cn.setBillDate(dto.billDate() != null ? dto.billDate() : LocalDate.now());
        cn.setDueDate(dto.dueDate() != null ? dto.dueDate() : LocalDate.now());
        cn.setNarration(dto.narration());
        applyOtherInfo(cn, dto);
        cn.setState("DRAFT");
        if (dto.reversedBillId() != null) {
            cn.setReversedBill(findBill(dto.reversedBillId()));
        }
        applyBillLines(cn, dto.lines());
        computeBillTotals(cn);
        VendorBill saved = billRepository.save(cn);
        saved.setName("VCN" + String.format("%05d", saved.getId()));
        return toDto(billRepository.save(saved));
    }

    @Transactional
    public VendorBillDto postBill(Long id) {
        VendorBill bill = findBill(id);
        if (!"DRAFT".equals(bill.getState())) {
            throw new BadRequestException("Only draft documents can be posted");
        }
        if (bill.getAmountTotal().signum() == 0) {
            throw new BadRequestException("Cannot post a document with zero total");
        }

        boolean creditNote = "CREDIT_NOTE".equals(bill.getDocumentType());
        Account payable = accountingService.payableAccount(bill.getPartner());
        Account defaultExpense = accountingService.account(AccountingService.ACC_EXPENSE);
        Account taxReceivable = accountingService.account(AccountingService.ACC_TAX_RECEIVABLE);

        List<JournalEntryLine> lines = new ArrayList<>();
        if (creditNote) {
            // Reverse of bill: DR AP, CR expense/tax
            lines.add(accountingService.line(payable, bill.getPartner(),
                    "Vendor Credit Note " + bill.getName(), bill.getAmountTotal(), BigDecimal.ZERO));
            for (VendorBillLine billLine : bill.getLines()) {
                Account expense = billLine.getAccount() != null ? billLine.getAccount() : defaultExpense;
                String label = billLine.getDescription() != null ? billLine.getDescription() : "Credit note";
                lines.add(accountingService.line(expense, bill.getPartner(),
                        label, BigDecimal.ZERO, billLine.getSubtotal()));
            }
            if (bill.getAmountTax().signum() > 0) {
                lines.add(accountingService.line(taxReceivable, bill.getPartner(),
                        "Input tax", BigDecimal.ZERO, bill.getAmountTax()));
            }
        } else {
            for (VendorBillLine billLine : bill.getLines()) {
                Account expense = billLine.getAccount() != null ? billLine.getAccount() : defaultExpense;
                String label = billLine.getDescription() != null ? billLine.getDescription()
                        : "Vendor Bill " + bill.getName();
                lines.add(accountingService.line(expense, bill.getPartner(),
                        label, billLine.getSubtotal(), BigDecimal.ZERO));
            }
            if (bill.getAmountTax().signum() > 0) {
                lines.add(accountingService.line(taxReceivable, bill.getPartner(),
                        "Input tax", bill.getAmountTax(), BigDecimal.ZERO));
            }
            lines.add(accountingService.line(payable, bill.getPartner(),
                    "Vendor Bill " + bill.getName(), BigDecimal.ZERO, bill.getAmountTotal()));
        }

        JournalEntry entry = accountingService.postEntry(
                accountingService.journalByType("PURCHASE"),
                bill.getBillDate(),
                bill.getName(),
                lines);

        if (creditNote && bill.getReversedBill() != null
                && bill.getReversedBill().getJournalEntry() != null) {
            accountingService.autoReconcile(
                    entry,
                    payable.getCode(),
                    bill.getPartner().getId(),
                    bill.getAmountTotal(),
                    bill.getReversedBill().getJournalEntry().getId());
        }

        bill.setJournalEntry(entry);
        bill.setState("POSTED");
        documentHelper.postAnalyticForEntry(entry, null);
        return toDto(billRepository.save(bill));
    }

    @Transactional
    public VendorBillDto payBill(Long id, PayRequest request) {
        VendorBill bill = findBill(id);
        if ("CREDIT_NOTE".equals(bill.getDocumentType())) {
            throw new BadRequestException("Use refund for vendor credit notes");
        }
        if (!"POSTED".equals(bill.getState())) {
            throw new BadRequestException("Only posted bills can be paid");
        }
        BigDecimal alreadyPaid = accountingService.sumPaidForBill(id);
        BigDecimal remaining = bill.getAmountTotal().subtract(alreadyPaid);
        if (remaining.signum() <= 0) {
            throw new BadRequestException("Bill is already fully paid");
        }
        BigDecimal amount = (request != null && request.amount() != null)
                ? request.amount() : remaining;
        if (amount.signum() <= 0) {
            throw new BadRequestException("Payment amount must be positive");
        }
        if (amount.compareTo(remaining) > 0) {
            amount = remaining;
        }

        accountingService.createPayment(new PaymentDto(
                null, bill.getPartner().getId(), null,
                request != null ? request.journalId() : null, null,
                amount, LocalDate.now(), "OUTBOUND",
                "Payment for " + bill.getName(),
                null, bill.getId(),
                bill.getJournalEntry() != null ? bill.getJournalEntry().getId() : null));

        if (alreadyPaid.add(amount).compareTo(bill.getAmountTotal()) >= 0) {
            bill.setState("PAID");
            billRepository.save(bill);
        }
        return toDto(bill);
    }

    /** Register a vendor refund against a posted credit note (INBOUND + AP). */
    @Transactional
    public VendorBillDto refundCreditNote(Long id, PayRequest request) {
        VendorBill cn = findBill(id);
        if (!"CREDIT_NOTE".equals(cn.getDocumentType())) {
            throw new BadRequestException("Only credit notes can be refunded");
        }
        if (!"POSTED".equals(cn.getState())) {
            throw new BadRequestException("Only posted credit notes can be refunded");
        }
        BigDecimal alreadyRefunded = accountingService.sumPaidForBill(id);
        BigDecimal remaining = cn.getAmountTotal().subtract(alreadyRefunded);
        if (remaining.signum() <= 0) {
            throw new BadRequestException("Credit note is already fully refunded");
        }
        BigDecimal amount = (request != null && request.amount() != null)
                ? request.amount() : remaining;
        if (amount.signum() <= 0) {
            throw new BadRequestException("Refund amount must be positive");
        }
        if (amount.compareTo(remaining) > 0) {
            amount = remaining;
        }

        accountingService.createPayment(new PaymentDto(
                null, cn.getPartner().getId(), null,
                request != null ? request.journalId() : null, null,
                amount, LocalDate.now(), "INBOUND",
                "Refund for " + cn.getName(),
                null, cn.getId(),
                cn.getJournalEntry() != null ? cn.getJournalEntry().getId() : null));

        if (alreadyRefunded.add(amount).compareTo(cn.getAmountTotal()) >= 0) {
            cn.setState("PAID");
            billRepository.save(cn);
        }
        return toDto(cn);
    }

    @Transactional
    public VendorBillDto cancelBill(Long id) {
        VendorBill bill = findBill(id);
        if ("CANCELLED".equals(bill.getState())) {
            return toDto(bill);
        }
        if ("PAID".equals(bill.getState())) {
            throw new BadRequestException("Paid bills cannot be cancelled. Reset payments first.");
        }
        if ("POSTED".equals(bill.getState())) {
            assertNoBillPayments(id);
            unlinkAndDeleteJournalEntry(bill);
        }
        bill.setState("CANCELLED");
        return toDto(billRepository.save(bill));
    }

    @Transactional
    public VendorBillDto resetBillToDraft(Long id) {
        VendorBill bill = findBill(id);
        if ("DRAFT".equals(bill.getState())) {
            return toDto(bill);
        }
        if ("PAID".equals(bill.getState())) {
            throw new BadRequestException("Paid bills cannot be reset to draft");
        }
        if ("POSTED".equals(bill.getState())) {
            assertNoBillPayments(id);
            unlinkAndDeleteJournalEntry(bill);
        }
        bill.setState("DRAFT");
        return toDto(billRepository.save(bill));
    }

    private void assertNoBillPayments(Long billId) {
        BigDecimal paid = accountingService.sumPaidForBill(billId);
        if (paid.signum() > 0) {
            throw new BadRequestException("Cannot modify: bill has registered payments totaling " + paid);
        }
    }

    private void unlinkAndDeleteJournalEntry(VendorBill bill) {
        if (bill.getJournalEntry() == null) return;
        Long entryId = bill.getJournalEntry().getId();
        bill.setJournalEntry(null);
        billRepository.save(bill);
        accountingService.deletePostedEntry(entryId);
    }

    // ---------- helpers ----------

    private PurchaseOrder findOrder(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Purchase order not found: " + id));
    }

    private VendorBill findBill(Long id) {
        return billRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Vendor bill not found: " + id));
    }

    private Partner resolvePartner(Long id) {
        if (id == null) throw new BadRequestException("partnerId is required");
        return partnerRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Partner not found: " + id));
    }

    private void applyLines(PurchaseOrder order, List<PurchaseLineDto> lineDtos) {
        if (lineDtos == null) return;
        for (PurchaseLineDto ld : lineDtos) {
            PurchaseOrderLine line = new PurchaseOrderLine();
            Product product = ld.productId() != null
                    ? productRepository.findById(ld.productId())
                        .orElseThrow(() -> new NotFoundException("Product not found: " + ld.productId()))
                    : null;
            line.setProduct(product);
            line.setDescription(ld.description() != null ? ld.description()
                    : (product != null ? product.getName() : null));
            line.setQuantity(ld.quantity() == null ? BigDecimal.ONE : ld.quantity());
            line.setUnitPrice(resolveUnitPrice(ld, product));
            line.setTax(documentHelper.resolveTax(
                    ld.taxId(), product != null ? product.getTax() : null, null, null));
            line.setSubtotal(line.getQuantity().multiply(line.getUnitPrice()).setScale(2, RoundingMode.HALF_UP));
            order.addLine(line);
        }
    }

    private BigDecimal resolveUnitPrice(PurchaseLineDto ld, Product product) {
        if (ld.unitPrice() != null) return ld.unitPrice();
        return product != null ? product.getCostPrice() : BigDecimal.ZERO;
    }

    private void computeTotals(PurchaseOrder order) {
        BigDecimal untaxed = BigDecimal.ZERO;
        BigDecimal tax = BigDecimal.ZERO;
        for (PurchaseOrderLine line : order.getLines()) {
            untaxed = untaxed.add(line.getSubtotal());
            if (line.getTax() != null) {
                tax = tax.add(line.getSubtotal()
                        .multiply(line.getTax().getRate()).divide(HUNDRED, 2, RoundingMode.HALF_UP));
            }
        }
        order.setAmountUntaxed(untaxed.setScale(2, RoundingMode.HALF_UP));
        order.setAmountTax(tax.setScale(2, RoundingMode.HALF_UP));
        order.setAmountTotal(untaxed.add(tax).setScale(2, RoundingMode.HALF_UP));
    }

    private void computeBillTotals(VendorBill bill) {
        BigDecimal untaxed = BigDecimal.ZERO;
        BigDecimal tax = BigDecimal.ZERO;
        for (VendorBillLine line : bill.getLines()) {
            untaxed = untaxed.add(line.getSubtotal());
            if (line.getTax() != null) {
                tax = tax.add(line.getSubtotal()
                        .multiply(line.getTax().getRate()).divide(HUNDRED, 2, RoundingMode.HALF_UP));
            }
        }
        bill.setAmountUntaxed(untaxed.setScale(2, RoundingMode.HALF_UP));
        bill.setAmountTax(tax.setScale(2, RoundingMode.HALF_UP));
        bill.setAmountTotal(untaxed.add(tax).setScale(2, RoundingMode.HALF_UP));
    }

    private PurchaseOrderDto toDto(PurchaseOrder o) {
        List<PurchaseLineDto> lines = o.getLines().stream().map(l -> new PurchaseLineDto(
                l.getId(),
                l.getProduct() != null ? l.getProduct().getId() : null,
                l.getProduct() != null ? l.getProduct().getName() : null,
                l.getDescription(),
                l.getQuantity(), l.getUnitPrice(),
                l.getTax() != null ? l.getTax().getId() : null,
                l.getTax() != null ? l.getTax().getRate() : null,
                l.getSubtotal(),
                null, null, null
        )).collect(Collectors.toList());
        return new PurchaseOrderDto(o.getId(), o.getName(),
                o.getPartner().getId(), o.getPartner().getName(),
                o.getOrderDate(), o.getState(),
                o.getAmountUntaxed(), o.getAmountTax(), o.getAmountTotal(), lines);
    }

    private VendorBillDto toDto(VendorBill b) {
        List<PurchaseLineDto> lines = b.getLines().stream().map(l -> new PurchaseLineDto(
                l.getId(),
                l.getProduct() != null ? l.getProduct().getId() : null,
                l.getProduct() != null ? l.getProduct().getName() : null,
                l.getDescription(),
                l.getQuantity(), l.getUnitPrice(),
                l.getTax() != null ? l.getTax().getId() : null,
                l.getTax() != null ? l.getTax().getRate() : null,
                l.getSubtotal(),
                l.getAccount() != null ? l.getAccount().getId() : null,
                l.getAccount() != null ? l.getAccount().getCode() : null,
                l.getAccount() != null ? l.getAccount().getName() : null
        )).collect(Collectors.toList());
        return new VendorBillDto(
                b.getId(), b.getName(),
                b.getPurchaseOrder() != null ? b.getPurchaseOrder().getId() : null,
                b.getPartner().getId(), b.getPartner().getName(),
                b.getBillDate(), b.getDueDate(), b.getNarration(),
                b.getVendorReference(), b.getRecipientBank(), b.getPaymentReference(),
                b.getDeliveryDate(), b.getCompanyName(),
                b.getFiscalPosition() != null ? b.getFiscalPosition().getId() : null,
                b.getFiscalPosition() != null ? b.getFiscalPosition().getName() : null,
                b.getPaymentMethod(), b.getAutoPost(), b.isReviewed(),
                b.getState(),
                b.getAmountUntaxed(), b.getAmountTax(), b.getAmountTotal(),
                b.getJournalEntry() != null ? b.getJournalEntry().getId() : null,
                b.getDocumentType() != null ? b.getDocumentType() : "BILL",
                b.getReversedBill() != null ? b.getReversedBill().getId() : null,
                b.getReversedBill() != null ? b.getReversedBill().getName() : null,
                b.getPaymentTerm() != null ? b.getPaymentTerm().getId() : null,
                b.getPaymentTerm() != null ? b.getPaymentTerm().getName() : null,
                b.getCurrency() != null ? b.getCurrency().getId() : null,
                b.getCurrency() != null ? b.getCurrency().getCode() : null,
                lines);
    }
}
