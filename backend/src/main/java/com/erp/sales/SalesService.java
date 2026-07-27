package com.erp.sales;

import com.erp.accounting.Account;
import com.erp.accounting.AccountingService;
import com.erp.accounting.AnalyticAccount;
import com.erp.accounting.AnalyticAccountRepository;
import com.erp.accounting.CompanySettings;
import com.erp.accounting.CompanySettingsRepository;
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
import com.erp.localization.LocalizationPackage;
import com.erp.localization.ZatcaPhase1QrService;
import com.erp.masterdata.CurrencyRepository;
import com.erp.masterdata.InventoryService;
import com.erp.masterdata.*;
import com.erp.sales.dto.CustomerInvoiceDto;
import com.erp.sales.dto.SaleLineDto;
import com.erp.sales.dto.SaleOptionalLineDto;
import com.erp.sales.dto.SaleOrderDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class SalesService {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final SaleOrderRepository orderRepository;
    private final CustomerInvoiceRepository invoiceRepository;
    private final PartnerRepository partnerRepository;
    private final ProductRepository productRepository;
    private final UomRepository uomRepository;
    private final FiscalPositionRepository fiscalPositionRepository;
    private final PaymentTermRepository paymentTermRepository;
    private final CurrencyRepository currencyRepository;
    private final AnalyticAccountRepository analyticAccountRepository;
    private final AccountingService accountingService;
    private final DocumentAccountingHelper documentHelper;
    private final InventoryService inventoryService;
    private final ListQueryService listQueryService;
    private final CreditLimitService creditLimitService;
    private final CompanySettingsRepository companySettingsRepository;
    private final ZatcaPhase1QrService zatcaPhase1QrService;

    public SalesService(SaleOrderRepository orderRepository,
                        CustomerInvoiceRepository invoiceRepository,
                        PartnerRepository partnerRepository,
                        ProductRepository productRepository,
                        UomRepository uomRepository,
                        FiscalPositionRepository fiscalPositionRepository,
                        PaymentTermRepository paymentTermRepository,
                        CurrencyRepository currencyRepository,
                        AnalyticAccountRepository analyticAccountRepository,
                        AccountingService accountingService,
                        DocumentAccountingHelper documentHelper,
                        InventoryService inventoryService,
                        ListQueryService listQueryService,
                        CreditLimitService creditLimitService,
                        CompanySettingsRepository companySettingsRepository,
                        ZatcaPhase1QrService zatcaPhase1QrService) {
        this.orderRepository = orderRepository;
        this.invoiceRepository = invoiceRepository;
        this.partnerRepository = partnerRepository;
        this.productRepository = productRepository;
        this.uomRepository = uomRepository;
        this.fiscalPositionRepository = fiscalPositionRepository;
        this.paymentTermRepository = paymentTermRepository;
        this.currencyRepository = currencyRepository;
        this.analyticAccountRepository = analyticAccountRepository;
        this.accountingService = accountingService;
        this.documentHelper = documentHelper;
        this.inventoryService = inventoryService;
        this.listQueryService = listQueryService;
        this.creditLimitService = creditLimitService;
        this.companySettingsRepository = companySettingsRepository;
        this.zatcaPhase1QrService = zatcaPhase1QrService;
    }

    // ---------- Orders ----------

    @Transactional(readOnly = true)
    public List<SaleOrderDto> listOrders() {
        return orderRepository.findAllByOrderByIdDesc().stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ListResult<SaleOrderDto> listOrders(ListQueryParams query) {
        return listQueryService.query("SaleOrder", orderRepository, query, this::toDto);
    }

    @Transactional(readOnly = true)
    public SaleOrderDto getOrder(Long id) {
        return toDto(findOrder(id));
    }

    @Transactional
    public SaleOrderDto createOrder(SaleOrderDto dto) {
        SaleOrder order = new SaleOrder();
        order.setPartner(resolvePartner(dto.partnerId()));
        order.setOrderDate(dto.orderDate() == null ? LocalDate.now() : dto.orderDate());
        order.setState("DRAFT");
        applyOtherInfo(order, dto);
        applyLines(order, dto.lines());
        applyOptionalLines(order, dto.optionalLines());
        computeTotals(order);
        SaleOrder saved = orderRepository.save(order);
        saved.setName("SO" + String.format("%05d", saved.getId()));
        return toDto(orderRepository.save(saved));
    }

    @Transactional
    public SaleOrderDto updateOrder(Long id, SaleOrderDto dto) {
        SaleOrder order = findOrder(id);
        if (!"DRAFT".equals(order.getState())) {
            throw new BadRequestException("Only draft orders can be edited");
        }
        order.setPartner(resolvePartner(dto.partnerId()));
        if (dto.orderDate() != null) order.setOrderDate(dto.orderDate());
        applyOtherInfo(order, dto);
        order.getLines().clear();
        applyLines(order, dto.lines());
        order.getOptionalLines().clear();
        applyOptionalLines(order, dto.optionalLines());
        computeTotals(order);
        order.setUpdatedAt(Instant.now());
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public SaleOrderDto confirmOrder(Long id) {
        SaleOrder order = findOrder(id);
        if (!"DRAFT".equals(order.getState())) {
            throw new BadRequestException("Only draft orders can be confirmed");
        }
        creditLimitService.assertWithinLimit(order.getPartner(), order.getAmountTotal());
        order.setState("CONFIRMED");
        order.setUpdatedAt(Instant.now());
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public SaleOrderDto cancelOrder(Long id) {
        SaleOrder order = findOrder(id);
        order.setState("CANCELLED");
        order.setUpdatedAt(Instant.now());
        return toDto(orderRepository.save(order));
    }

    @Transactional
    public void deleteOrder(Long id) {
        SaleOrder order = findOrder(id);
        if (!"DRAFT".equals(order.getState()) && !"CANCELLED".equals(order.getState())) {
            throw new BadRequestException("Only draft or cancelled orders can be deleted");
        }
        orderRepository.delete(order);
    }

    @Transactional
    public void deleteDraftInvoice(Long id) {
        CustomerInvoice invoice = findInvoice(id);
        if (!"DRAFT".equals(invoice.getState()) && !"CANCELLED".equals(invoice.getState())) {
            throw new BadRequestException("Only draft or cancelled invoices can be deleted");
        }
        if (invoice.getJournalEntry() != null) {
            unlinkAndDeleteJournalEntry(invoice);
        }
        invoiceRepository.delete(invoice);
    }

    // ---------- Invoices ----------

    @Transactional
    public CustomerInvoiceDto createInvoiceFromOrder(Long orderId) {
        SaleOrder order = findOrder(orderId);
        if (!"CONFIRMED".equals(order.getState()) && !"DONE".equals(order.getState())) {
            throw new BadRequestException("Order must be confirmed before invoicing");
        }
        CustomerInvoice invoice = new CustomerInvoice();
        invoice.setDocumentType("INVOICE");
        invoice.setSaleOrder(order);
        invoice.setPartner(order.getPartner());
        invoice.setInvoiceDate(LocalDate.now());
        invoice.setState("DRAFT");
        invoice.setSalesperson(order.getSalesperson());
        invoice.setSalesTeam(order.getSalesTeam());
        invoice.setCompanyName(order.getCompanyName());
        invoice.setCustomerReference(order.getCustomerReference());
        invoice.setCampaign(order.getCampaign());
        invoice.setMedium(order.getMedium());
        invoice.setSource(order.getSource());
        invoice.setIncoterm(order.getIncoterm());
        invoice.setIncotermLocation(order.getIncotermLocation());
        invoice.setFiscalPosition(order.getFiscalPosition());
        if (order.getDeliveryDate() != null) {
            invoice.setDeliveryDate(order.getDeliveryDate().toLocalDate());
        }
        for (SaleOrderLine ol : order.getLines()) {
            CustomerInvoiceLine il = new CustomerInvoiceLine();
            il.setProduct(ol.getProduct());
            il.setDescription(ol.getDescription());
            il.setQuantity(ol.getQuantity());
            // Keep discounted unit economics: store effective price after discount
            BigDecimal effective = ol.getSubtotal().divide(
                    ol.getQuantity().signum() == 0 ? BigDecimal.ONE : ol.getQuantity(),
                    2, RoundingMode.HALF_UP);
            il.setUnitPrice(effective);
            il.setTax(ol.getTax());
            il.setSubtotal(ol.getSubtotal());
            il.setAccount(accountingService.account(AccountingService.ACC_SALES_INCOME));
            invoice.addLine(il);
        }
        computeInvoiceTotals(invoice);
        CustomerInvoice saved = invoiceRepository.save(invoice);
        saved.setName("INV" + String.format("%05d", saved.getId()));
        order.setState("DONE");
        orderRepository.save(order);
        return toDto(invoiceRepository.save(saved));
    }

    @Transactional
    public CustomerInvoiceDto createInvoice(CustomerInvoiceDto dto) {
        if (dto.partnerId() == null) throw new BadRequestException("Customer is required");
        CustomerInvoice invoice = new CustomerInvoice();
        invoice.setDocumentType("INVOICE");
        invoice.setPartner(resolvePartner(dto.partnerId()));
        invoice.setInvoiceDate(dto.invoiceDate() != null ? dto.invoiceDate() : LocalDate.now());
        applyDocumentTerms(invoice, dto.paymentTermId(), dto.dueDate(), dto.currencyId());
        invoice.setNarration(dto.narration());
        applyOtherInfo(invoice, dto);
        invoice.setState("DRAFT");
        applyInvoiceLines(invoice, dto.lines());
        computeInvoiceTotals(invoice);
        CustomerInvoice saved = invoiceRepository.save(invoice);
        saved.setName("INV" + String.format("%05d", saved.getId()));
        return toDto(invoiceRepository.save(saved));
    }

    @Transactional
    public CustomerInvoiceDto updateDraftInvoice(Long id, CustomerInvoiceDto dto) {
        CustomerInvoice invoice = findInvoice(id);
        if (!"DRAFT".equals(invoice.getState())) {
            throw new BadRequestException("Only draft invoices can be edited");
        }
        if (dto.partnerId() != null) invoice.setPartner(resolvePartner(dto.partnerId()));
        if (dto.invoiceDate() != null) invoice.setInvoiceDate(dto.invoiceDate());
        applyDocumentTerms(invoice, dto.paymentTermId(), dto.dueDate(), dto.currencyId());
        invoice.setNarration(dto.narration());
        applyOtherInfo(invoice, dto);
        if (dto.lines() != null) {
            invoice.getLines().clear();
            applyInvoiceLines(invoice, dto.lines());
            computeInvoiceTotals(invoice);
        }
        return toDto(invoiceRepository.save(invoice));
    }

    private void applyOtherInfo(CustomerInvoice invoice, CustomerInvoiceDto dto) {
        if (dto.customerReference() != null) invoice.setCustomerReference(dto.customerReference());
        if (dto.salesperson() != null) invoice.setSalesperson(dto.salesperson());
        if (dto.salesTeam() != null) invoice.setSalesTeam(dto.salesTeam());
        if (dto.recipientBank() != null) invoice.setRecipientBank(dto.recipientBank());
        if (dto.paymentReference() != null) invoice.setPaymentReference(dto.paymentReference());
        if (dto.deliveryDate() != null) invoice.setDeliveryDate(dto.deliveryDate());
        if (dto.campaign() != null) invoice.setCampaign(dto.campaign());
        if (dto.medium() != null) invoice.setMedium(dto.medium());
        if (dto.source() != null) invoice.setSource(dto.source());
        if (dto.companyName() != null) invoice.setCompanyName(dto.companyName());
        if (dto.incoterm() != null) invoice.setIncoterm(dto.incoterm());
        if (dto.incotermLocation() != null) invoice.setIncotermLocation(dto.incotermLocation());
        if (dto.inalterabilityHash() != null) invoice.setInalterabilityHash(dto.inalterabilityHash());
        if (dto.paymentMethod() != null) invoice.setPaymentMethod(dto.paymentMethod());
        if (dto.autoPost() != null) invoice.setAutoPost(dto.autoPost());
        if (dto.reviewed() != null) invoice.setReviewed(dto.reviewed());
        if (dto.fiscalPositionId() != null) {
            FiscalPosition fp = fiscalPositionRepository.findById(dto.fiscalPositionId())
                    .orElseThrow(() -> new NotFoundException("Fiscal position not found"));
            invoice.setFiscalPosition(fp);
        } else if (invoice.getFiscalPosition() == null && invoice.getPartner() != null
                && invoice.getPartner().getFiscalPosition() != null) {
            invoice.setFiscalPosition(invoice.getPartner().getFiscalPosition());
        }
    }

    private void applyDocumentTerms(CustomerInvoice invoice, Long paymentTermId,
                                    LocalDate manualDueDate, Long currencyId) {
        PaymentTerm term = null;
        if (paymentTermId != null) {
            term = paymentTermRepository.findById(paymentTermId)
                    .orElseThrow(() -> new NotFoundException("Payment term not found"));
        } else if (invoice.getPartner() != null && invoice.getPartner().getPaymentTerm() != null) {
            term = invoice.getPartner().getPaymentTerm();
        }
        invoice.setPaymentTerm(term);
        invoice.setDueDate(documentHelper.computeDueDate(
                invoice.getInvoiceDate(), term, manualDueDate));
        if (currencyId != null) {
            invoice.setCurrency(currencyRepository.findById(currencyId)
                    .orElseThrow(() -> new NotFoundException("Currency not found")));
        } else if (invoice.getCurrency() == null) {
            currencyRepository.findByCode("USD").ifPresent(invoice::setCurrency);
        }
    }

    private void applyInvoiceLines(CustomerInvoice invoice, List<SaleLineDto> lineDtos) {
        if (lineDtos == null) return;
        Account defaultIncome = accountingService.account(AccountingService.ACC_SALES_INCOME);
        for (SaleLineDto ld : lineDtos) {
            CustomerInvoiceLine line = new CustomerInvoiceLine();
            Product product = ld.productId() != null
                    ? productRepository.findById(ld.productId())
                        .orElseThrow(() -> new NotFoundException("Product not found: " + ld.productId()))
                    : null;
            line.setProduct(product);
            line.setDescription(ld.description() != null ? ld.description()
                    : (product != null ? product.getName() : null));
            line.setQuantity(ld.quantity() != null ? ld.quantity() : BigDecimal.ONE);
            BigDecimal price = ld.unitPrice() != null ? ld.unitPrice()
                    : (product != null ? product.getSalePrice() : BigDecimal.ZERO);
            line.setUnitPrice(price);
            Account account = ld.accountId() != null
                    ? accountingService.accountById(ld.accountId())
                    : defaultIncome;
            line.setTax(documentHelper.resolveTax(
                    ld.taxId(), product != null ? product.getTax() : null,
                    account, invoice.getFiscalPosition()));
            line.setAccount(account);
            line.setSubtotal(line.getQuantity().multiply(line.getUnitPrice()).setScale(2, RoundingMode.HALF_UP));
            invoice.addLine(line);
        }
    }

    @Transactional(readOnly = true)
    public List<CustomerInvoiceDto> listInvoices() {
        return listInvoices("INVOICE");
    }

    @Transactional(readOnly = true)
    public List<CustomerInvoiceDto> listInvoices(String documentType) {
        String type = documentType == null || documentType.isBlank() ? "INVOICE" : documentType;
        if ("ALL".equalsIgnoreCase(type)) {
            return invoiceRepository.findAllByOrderByIdDesc().stream().map(this::toDto).collect(Collectors.toList());
        }
        return invoiceRepository.findByDocumentTypeOrderByIdDesc(type).stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ListResult<CustomerInvoiceDto> listInvoices(ListQueryParams query, String documentType) {
        String type = documentType == null || documentType.isBlank() ? "INVOICE" : documentType;
        List<CustomerInvoiceDto> all = listInvoices(type);
        return listQueryService.filterDtos(
                all,
                query,
                List.of("name", "partnerName", "invoiceDate", "state", "amountTotal")
        );
    }

    @Transactional(readOnly = true)
    public CustomerInvoiceDto getInvoice(Long id) {
        return toDto(findInvoice(id));
    }

    /** Create a draft credit note that reverses a posted/paid customer invoice. */
    @Transactional
    public CustomerInvoiceDto createCreditNoteFromInvoice(Long invoiceId) {
        CustomerInvoice source = findInvoice(invoiceId);
        if (!"INVOICE".equals(source.getDocumentType())) {
            throw new BadRequestException("Can only create a credit note from a customer invoice");
        }
        if (!"POSTED".equals(source.getState()) && !"PAID".equals(source.getState())) {
            throw new BadRequestException("Invoice must be posted or paid before creating a credit note");
        }

        CustomerInvoice cn = new CustomerInvoice();
        cn.setDocumentType("CREDIT_NOTE");
        cn.setReversedInvoice(source);
        cn.setPartner(source.getPartner());
        cn.setInvoiceDate(LocalDate.now());
        cn.setDueDate(LocalDate.now());
        cn.setNarration("Credit note for " + source.getName());
        cn.setState("DRAFT");
        cn.setSalesperson(source.getSalesperson());
        cn.setSalesTeam(source.getSalesTeam());
        cn.setCompanyName(source.getCompanyName());
        cn.setCustomerReference(source.getCustomerReference());
        cn.setCampaign(source.getCampaign());
        cn.setMedium(source.getMedium());
        cn.setSource(source.getSource());
        cn.setIncoterm(source.getIncoterm());
        cn.setIncotermLocation(source.getIncotermLocation());
        cn.setFiscalPosition(source.getFiscalPosition());
        cn.setPaymentMethod(source.getPaymentMethod());

        for (CustomerInvoiceLine src : source.getLines()) {
            CustomerInvoiceLine line = new CustomerInvoiceLine();
            line.setProduct(src.getProduct());
            line.setDescription(src.getDescription());
            line.setQuantity(src.getQuantity());
            line.setUnitPrice(src.getUnitPrice());
            line.setTax(src.getTax());
            line.setSubtotal(src.getSubtotal());
            line.setAccount(src.getAccount() != null
                    ? src.getAccount()
                    : accountingService.account(AccountingService.ACC_SALES_INCOME));
            cn.addLine(line);
        }
        computeInvoiceTotals(cn);
        CustomerInvoice saved = invoiceRepository.save(cn);
        saved.setName("CN" + String.format("%05d", saved.getId()));
        return toDto(invoiceRepository.save(saved));
    }

    /** Standalone draft credit note. */
    @Transactional
    public CustomerInvoiceDto createCreditNote(CustomerInvoiceDto dto) {
        if (dto.partnerId() == null) throw new BadRequestException("Customer is required");
        CustomerInvoice cn = new CustomerInvoice();
        cn.setDocumentType("CREDIT_NOTE");
        cn.setPartner(resolvePartner(dto.partnerId()));
        cn.setInvoiceDate(dto.invoiceDate() != null ? dto.invoiceDate() : LocalDate.now());
        cn.setDueDate(dto.dueDate() != null ? dto.dueDate() : LocalDate.now());
        cn.setNarration(dto.narration());
        applyOtherInfo(cn, dto);
        cn.setState("DRAFT");
        if (dto.reversedInvoiceId() != null) {
            cn.setReversedInvoice(findInvoice(dto.reversedInvoiceId()));
        }
        applyInvoiceLines(cn, dto.lines());
        computeInvoiceTotals(cn);
        CustomerInvoice saved = invoiceRepository.save(cn);
        saved.setName("CN" + String.format("%05d", saved.getId()));
        return toDto(invoiceRepository.save(saved));
    }

    @Transactional
    public CustomerInvoiceDto postInvoice(Long id) {
        CustomerInvoice invoice = findInvoice(id);
        if (!"DRAFT".equals(invoice.getState())) {
            throw new BadRequestException("Only draft documents can be posted");
        }
        if (invoice.getAmountTotal().signum() == 0) {
            throw new BadRequestException("Cannot post a document with zero total");
        }
        if (!"CREDIT_NOTE".equals(invoice.getDocumentType())) {
            if (invoice.getSaleOrder() != null) {
                creditLimitService.assertWithinLimit(invoice.getPartner(), BigDecimal.ZERO);
            } else {
                creditLimitService.assertWithinLimit(invoice.getPartner(), invoice.getAmountTotal());
            }
        }

        boolean creditNote = "CREDIT_NOTE".equals(invoice.getDocumentType());
        Account receivable = accountingService.receivableAccount(invoice.getPartner());
        Account defaultIncome = accountingService.account(AccountingService.ACC_SALES_INCOME);
        Account taxPayable = accountingService.account(AccountingService.ACC_TAX_PAYABLE);

        List<JournalEntryLine> lines = new ArrayList<>();
        if (creditNote) {
            // Reverse of invoice: DR income/tax, CR receivable
            for (CustomerInvoiceLine invLine : invoice.getLines()) {
                Account income = invLine.getAccount() != null ? invLine.getAccount() : defaultIncome;
                String label = invLine.getDescription() != null ? invLine.getDescription() : "Credit note";
                lines.add(accountingService.line(income, invoice.getPartner(),
                        label, invLine.getSubtotal(), BigDecimal.ZERO));
            }
            if (invoice.getAmountTax().signum() > 0) {
                lines.add(accountingService.line(taxPayable, invoice.getPartner(),
                        "Tax", invoice.getAmountTax(), BigDecimal.ZERO));
            }
            lines.add(accountingService.line(receivable, invoice.getPartner(),
                    "Credit Note " + invoice.getName(), BigDecimal.ZERO, invoice.getAmountTotal()));
        } else {
            lines.add(accountingService.line(receivable, invoice.getPartner(),
                    "Customer Invoice " + invoice.getName(), invoice.getAmountTotal(), BigDecimal.ZERO));
            for (CustomerInvoiceLine invLine : invoice.getLines()) {
                Account income = invLine.getAccount() != null ? invLine.getAccount() : defaultIncome;
                String label = invLine.getDescription() != null ? invLine.getDescription() : "Sales income";
                lines.add(accountingService.line(income, invoice.getPartner(),
                        label, BigDecimal.ZERO, invLine.getSubtotal()));
            }
            if (invoice.getAmountTax().signum() > 0) {
                lines.add(accountingService.line(taxPayable, invoice.getPartner(),
                        "Tax", BigDecimal.ZERO, invoice.getAmountTax()));
            }
            if (!creditNote) {
                lines.addAll(inventoryService.cogsLinesForInvoiceLines(
                        invoice.getLines(), invoice.getInvoiceDate(), invoice.getName()));
            }
        }

        JournalEntry entry = accountingService.postEntry(
                accountingService.journalByType("SALE"),
                invoice.getInvoiceDate(),
                invoice.getName(),
                lines);

        // If credit note reverses a posted invoice, try to reconcile AR residual
        if (creditNote && invoice.getReversedInvoice() != null
                && invoice.getReversedInvoice().getJournalEntry() != null) {
            accountingService.autoReconcile(
                    entry,
                    receivable.getCode(),
                    invoice.getPartner().getId(),
                    invoice.getAmountTotal(),
                    invoice.getReversedInvoice().getJournalEntry().getId());
        }

        invoice.setJournalEntry(entry);
        invoice.setState("POSTED");
        maybeAttachZatcaQr(invoice);
        AnalyticAccount analytic = invoice.getSaleOrder() != null ? invoice.getSaleOrder().getAnalyticAccount() : null;
        documentHelper.postAnalyticForEntry(entry, analytic);
        return toDto(invoiceRepository.save(invoice));
    }

    private void maybeAttachZatcaQr(CustomerInvoice invoice) {
        CompanySettings company = companySettingsRepository.findAll().stream().findFirst().orElse(null);
        if (company == null) return;
        boolean saPack = LocalizationPackage.SA.code().equalsIgnoreCase(company.getFiscalLocalizationPackage());
        boolean partnerZatca = invoice.getPartner() != null
                && "ZATCA".equalsIgnoreCase(invoice.getPartner().getEinvoiceFormat());
        if (!saPack && !partnerZatca) return;
        if (company.getVat() == null || company.getVat().isBlank()
                || company.getCompanyName() == null || company.getCompanyName().isBlank()) {
            return;
        }
        OffsetDateTime ts = invoice.getInvoiceDate() != null
                ? invoice.getInvoiceDate().atStartOfDay().atOffset(ZoneOffset.UTC)
                : OffsetDateTime.now(ZoneOffset.UTC);
        invoice.setZatcaQrBase64(zatcaPhase1QrService.generatePngDataUrl(
                company, invoice.getAmountTotal(), invoice.getAmountTax(), ts));
    }

    @Transactional
    public CustomerInvoiceDto payInvoice(Long id, PayRequest request) {
        CustomerInvoice invoice = findInvoice(id);
        if ("CREDIT_NOTE".equals(invoice.getDocumentType())) {
            throw new BadRequestException("Use refund for credit notes");
        }
        if (!"POSTED".equals(invoice.getState())) {
            throw new BadRequestException("Only posted invoices can be paid");
        }
        BigDecimal alreadyPaid = accountingService.sumPaidForInvoice(id);
        BigDecimal remaining = invoice.getAmountTotal().subtract(alreadyPaid);
        if (remaining.signum() <= 0) {
            throw new BadRequestException("Invoice is already fully paid");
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
                null, invoice.getPartner().getId(), null,
                request != null ? request.journalId() : null, null,
                amount, LocalDate.now(), "INBOUND",
                "Payment for " + invoice.getName(),
                invoice.getId(), null,
                invoice.getJournalEntry() != null ? invoice.getJournalEntry().getId() : null));

        if (alreadyPaid.add(amount).compareTo(invoice.getAmountTotal()) >= 0) {
            invoice.setState("PAID");
            invoiceRepository.save(invoice);
        }
        return toDto(invoice);
    }

    /** Register a customer refund against a posted credit note (OUTBOUND + AR). */
    @Transactional
    public CustomerInvoiceDto refundCreditNote(Long id, PayRequest request) {
        CustomerInvoice cn = findInvoice(id);
        if (!"CREDIT_NOTE".equals(cn.getDocumentType())) {
            throw new BadRequestException("Only credit notes can be refunded");
        }
        if (!"POSTED".equals(cn.getState())) {
            throw new BadRequestException("Only posted credit notes can be refunded");
        }
        BigDecimal alreadyRefunded = accountingService.sumPaidForInvoice(id);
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
                amount, LocalDate.now(), "OUTBOUND",
                "Refund for " + cn.getName(),
                cn.getId(), null,
                cn.getJournalEntry() != null ? cn.getJournalEntry().getId() : null));

        if (alreadyRefunded.add(amount).compareTo(cn.getAmountTotal()) >= 0) {
            cn.setState("PAID"); // fully refunded
            invoiceRepository.save(cn);
        }
        return toDto(cn);
    }

    @Transactional
    public CustomerInvoiceDto cancelInvoice(Long id) {
        CustomerInvoice invoice = findInvoice(id);
        if ("CANCELLED".equals(invoice.getState())) {
            return toDto(invoice);
        }
        if ("PAID".equals(invoice.getState())) {
            throw new BadRequestException("Paid invoices cannot be cancelled. Reset payments first.");
        }
        if ("POSTED".equals(invoice.getState())) {
            assertNoPayments(id);
            unlinkAndDeleteJournalEntry(invoice);
        }
        invoice.setState("CANCELLED");
        return toDto(invoiceRepository.save(invoice));
    }

    @Transactional
    public CustomerInvoiceDto resetInvoiceToDraft(Long id) {
        CustomerInvoice invoice = findInvoice(id);
        if ("DRAFT".equals(invoice.getState())) {
            return toDto(invoice);
        }
        if ("PAID".equals(invoice.getState())) {
            throw new BadRequestException("Paid invoices cannot be reset to draft");
        }
        if ("POSTED".equals(invoice.getState())) {
            assertNoPayments(id);
            unlinkAndDeleteJournalEntry(invoice);
        }
        // CANCELLED → DRAFT also allowed (no JE)
        invoice.setState("DRAFT");
        invoice.setZatcaQrBase64(null);
        return toDto(invoiceRepository.save(invoice));
    }

    private void assertNoPayments(Long invoiceId) {
        BigDecimal paid = accountingService.sumPaidForInvoice(invoiceId);
        if (paid.signum() > 0) {
            throw new BadRequestException("Cannot modify: invoice has registered payments totaling " + paid);
        }
    }

    private void unlinkAndDeleteJournalEntry(CustomerInvoice invoice) {
        if (invoice.getJournalEntry() == null) return;
        Long entryId = invoice.getJournalEntry().getId();
        invoice.setJournalEntry(null);
        invoiceRepository.save(invoice);
        accountingService.deletePostedEntry(entryId);
    }

    // ---------- helpers ----------

    private SaleOrder findOrder(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Sale order not found: " + id));
    }

    private CustomerInvoice findInvoice(Long id) {
        return invoiceRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Customer invoice not found: " + id));
    }

    private Partner resolvePartner(Long id) {
        if (id == null) throw new BadRequestException("partnerId is required");
        return partnerRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Partner not found: " + id));
    }

    private void applyOtherInfo(SaleOrder order, SaleOrderDto dto) {
        if (dto.salesperson() != null) order.setSalesperson(dto.salesperson());
        if (dto.salesTeam() != null) order.setSalesTeam(dto.salesTeam());
        if (dto.companyName() != null) order.setCompanyName(dto.companyName());
        if (dto.onlineSignature() != null) order.setOnlineSignature(dto.onlineSignature());
        if (dto.onlinePayment() != null) order.setOnlinePayment(dto.onlinePayment());
        if (dto.customerReference() != null) order.setCustomerReference(dto.customerReference());
        if (dto.tags() != null) order.setTags(dto.tags());
        if (dto.sourceDocument() != null) order.setSourceDocument(dto.sourceDocument());
        if (dto.opportunity() != null) order.setOpportunity(dto.opportunity());
        if (dto.campaign() != null) order.setCampaign(dto.campaign());
        if (dto.medium() != null) order.setMedium(dto.medium());
        if (dto.source() != null) order.setSource(dto.source());
        if (dto.subscriptionStartDate() != null) order.setSubscriptionStartDate(dto.subscriptionStartDate());
        if (dto.incoterm() != null) order.setIncoterm(dto.incoterm());
        if (dto.incotermLocation() != null) order.setIncotermLocation(dto.incotermLocation());
        if (dto.shippingPolicy() != null) order.setShippingPolicy(dto.shippingPolicy());
        if (dto.deliveryDate() != null) order.setDeliveryDate(dto.deliveryDate());
        if (dto.notes() != null) order.setNotes(dto.notes());
        if (dto.fiscalPositionId() != null) {
            order.setFiscalPosition(fiscalPositionRepository.findById(dto.fiscalPositionId())
                    .orElseThrow(() -> new NotFoundException("Fiscal position not found")));
        }
        if (dto.analyticAccountId() != null) {
            order.setAnalyticAccount(analyticAccountRepository.findById(dto.analyticAccountId())
                    .orElseThrow(() -> new NotFoundException("Analytic account not found")));
        }
    }

    private void applyLines(SaleOrder order, List<SaleLineDto> lineDtos) {
        if (lineDtos == null) return;
        for (SaleLineDto ld : lineDtos) {
            SaleOrderLine line = new SaleOrderLine();
            Product product = ld.productId() != null
                    ? productRepository.findById(ld.productId())
                        .orElseThrow(() -> new NotFoundException("Product not found: " + ld.productId()))
                    : null;
            line.setProduct(product);
            line.setDescription(ld.description() != null ? ld.description()
                    : (product != null ? product.getName() : null));
            line.setQuantity(ld.quantity() == null ? BigDecimal.ONE : ld.quantity());
            line.setUnitPrice(resolveUnitPrice(ld, product));
            line.setDiscount(ld.discount() != null ? ld.discount() : BigDecimal.ZERO);
            line.setTax(resolveTax(ld, product, order.getFiscalPosition(), null));
            line.setUom(resolveUom(ld.uomId(), product));
            line.setSubtotal(lineSubtotal(line.getQuantity(), line.getUnitPrice(), line.getDiscount()));
            order.addLine(line);
        }
    }

    private void applyOptionalLines(SaleOrder order, List<SaleOptionalLineDto> lineDtos) {
        if (lineDtos == null) return;
        for (SaleOptionalLineDto ld : lineDtos) {
            SaleOrderOptionalLine line = new SaleOrderOptionalLine();
            Product product = ld.productId() != null
                    ? productRepository.findById(ld.productId())
                        .orElseThrow(() -> new NotFoundException("Product not found: " + ld.productId()))
                    : null;
            line.setProduct(product);
            line.setDescription(ld.description() != null ? ld.description()
                    : (product != null ? product.getName() : null));
            line.setQuantity(ld.quantity() == null ? BigDecimal.ONE : ld.quantity());
            line.setUnitPrice(ld.unitPrice() != null ? ld.unitPrice()
                    : (product != null ? product.getSalePrice() : BigDecimal.ZERO));
            line.setDiscount(ld.discount() != null ? ld.discount() : BigDecimal.ZERO);
            line.setUom(resolveUom(ld.uomId(), product));
            order.addOptionalLine(line);
        }
    }

    private Uom resolveUom(Long uomId, Product product) {
        if (uomId != null) {
            return uomRepository.findById(uomId)
                    .orElseThrow(() -> new NotFoundException("UoM not found: " + uomId));
        }
        return product != null ? product.getUom() : null;
    }

    private BigDecimal lineSubtotal(BigDecimal qty, BigDecimal price, BigDecimal discount) {
        BigDecimal disc = discount != null ? discount : BigDecimal.ZERO;
        BigDecimal factor = BigDecimal.ONE.subtract(disc.divide(HUNDRED, 6, RoundingMode.HALF_UP));
        return qty.multiply(price).multiply(factor).setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal resolveUnitPrice(SaleLineDto ld, Product product) {
        if (ld.unitPrice() != null) return ld.unitPrice();
        return product != null ? product.getSalePrice() : BigDecimal.ZERO;
    }

    private Tax resolveTax(SaleLineDto ld, Product product, FiscalPosition fp, Account account) {
        return documentHelper.resolveTax(ld.taxId(), product != null ? product.getTax() : null, account, fp);
    }

    private void computeTotals(SaleOrder order) {
        BigDecimal untaxed = BigDecimal.ZERO;
        BigDecimal tax = BigDecimal.ZERO;
        for (SaleOrderLine line : order.getLines()) {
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

    private void computeInvoiceTotals(CustomerInvoice invoice) {
        BigDecimal untaxed = BigDecimal.ZERO;
        BigDecimal tax = BigDecimal.ZERO;
        for (CustomerInvoiceLine line : invoice.getLines()) {
            untaxed = untaxed.add(line.getSubtotal());
            if (line.getTax() != null) {
                tax = tax.add(line.getSubtotal()
                        .multiply(line.getTax().getRate()).divide(HUNDRED, 2, RoundingMode.HALF_UP));
            }
        }
        invoice.setAmountUntaxed(untaxed.setScale(2, RoundingMode.HALF_UP));
        invoice.setAmountTax(tax.setScale(2, RoundingMode.HALF_UP));
        invoice.setAmountTotal(untaxed.add(tax).setScale(2, RoundingMode.HALF_UP));
    }

    private SaleOrderDto toDto(SaleOrder o) {
        List<SaleLineDto> lines = o.getLines().stream().map(l -> new SaleLineDto(
                l.getId(),
                l.getProduct() != null ? l.getProduct().getId() : null,
                l.getProduct() != null ? l.getProduct().getName() : null,
                l.getDescription(),
                l.getQuantity(), l.getUnitPrice(),
                l.getTax() != null ? l.getTax().getId() : null,
                l.getTax() != null ? l.getTax().getRate() : null,
                l.getSubtotal(),
                null, null, null,
                l.getUom() != null ? l.getUom().getId() : null,
                l.getUom() != null ? l.getUom().getName() : null,
                l.getDiscount()
        )).collect(Collectors.toList());
        List<SaleOptionalLineDto> optional = o.getOptionalLines().stream().map(l -> new SaleOptionalLineDto(
                l.getId(),
                l.getProduct() != null ? l.getProduct().getId() : null,
                l.getProduct() != null ? l.getProduct().getName() : null,
                l.getDescription(),
                l.getQuantity(),
                l.getUom() != null ? l.getUom().getId() : null,
                l.getUom() != null ? l.getUom().getName() : null,
                l.getUnitPrice(),
                l.getDiscount()
        )).collect(Collectors.toList());
        return new SaleOrderDto(
                o.getId(), o.getName(),
                o.getPartner().getId(), o.getPartner().getName(),
                o.getOrderDate(), o.getState(),
                o.getAmountUntaxed(), o.getAmountTax(), o.getAmountTotal(),
                o.getSalesperson(), o.getSalesTeam(), o.getCompanyName(),
                o.isOnlineSignature(), o.isOnlinePayment(),
                o.getCustomerReference(), o.getTags(),
                o.getFiscalPosition() != null ? o.getFiscalPosition().getId() : null,
                o.getFiscalPosition() != null ? o.getFiscalPosition().getName() : null,
                o.getAnalyticAccount() != null ? o.getAnalyticAccount().getId() : null,
                o.getAnalyticAccount() != null ? o.getAnalyticAccount().getName() : null,
                o.getSourceDocument(), o.getOpportunity(), o.getCampaign(),
                o.getMedium(), o.getSource(),
                o.getSubscriptionStartDate(),
                o.getIncoterm(), o.getIncotermLocation(), o.getShippingPolicy(),
                o.getDeliveryDate(), o.getNotes(),
                lines, optional);
    }

    private CustomerInvoiceDto toDto(CustomerInvoice inv) {
        List<SaleLineDto> lines = inv.getLines().stream().map(l -> new SaleLineDto(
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
                l.getAccount() != null ? l.getAccount().getName() : null,
                null, null, null
        )).collect(Collectors.toList());
        return new CustomerInvoiceDto(
                inv.getId(), inv.getName(),
                inv.getSaleOrder() != null ? inv.getSaleOrder().getId() : null,
                inv.getPartner().getId(), inv.getPartner().getName(),
                inv.getInvoiceDate(), inv.getDueDate(), inv.getNarration(),
                inv.getCustomerReference(), inv.getSalesperson(), inv.getSalesTeam(),
                inv.getRecipientBank(), inv.getPaymentReference(), inv.getDeliveryDate(),
                inv.getCampaign(), inv.getMedium(), inv.getSource(),
                inv.getCompanyName(), inv.getIncoterm(), inv.getIncotermLocation(),
                inv.getFiscalPosition() != null ? inv.getFiscalPosition().getId() : null,
                inv.getFiscalPosition() != null ? inv.getFiscalPosition().getName() : null,
                inv.getInalterabilityHash(), inv.getZatcaQrBase64(), inv.getPaymentMethod(), inv.getAutoPost(),
                inv.isReviewed(),
                inv.getState(),
                inv.getAmountUntaxed(), inv.getAmountTax(), inv.getAmountTotal(),
                inv.getJournalEntry() != null ? inv.getJournalEntry().getId() : null,
                inv.getDocumentType() != null ? inv.getDocumentType() : "INVOICE",
                inv.getReversedInvoice() != null ? inv.getReversedInvoice().getId() : null,
                inv.getReversedInvoice() != null ? inv.getReversedInvoice().getName() : null,
                inv.getPaymentTerm() != null ? inv.getPaymentTerm().getId() : null,
                inv.getPaymentTerm() != null ? inv.getPaymentTerm().getName() : null,
                inv.getCurrency() != null ? inv.getCurrency().getId() : null,
                inv.getCurrency() != null ? inv.getCurrency().getCode() : null,
                lines);
    }
}
