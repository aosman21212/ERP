package com.erp.accounting;

import com.erp.accounting.dto.JournalEntryDto;
import com.erp.accounting.dto.JournalEntryLineDto;
import com.erp.accounting.dto.PaymentDto;
import com.erp.cache.RedisCacheConfig;
import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import com.erp.common.list.ListQueryParams;
import com.erp.common.list.ListQueryService;
import com.erp.common.list.ListResult;
import com.erp.masterdata.Partner;
import com.erp.masterdata.PartnerRepository;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AccountingService {

    // Well-known account codes (Odoo-like chart of accounts)
    public static final String ACC_RECEIVABLE = "121000";
    public static final String ACC_PAYABLE = "211000";
    public static final String ACC_TAX_PAYABLE = "252000";
    public static final String ACC_TAX_RECEIVABLE = "132000";
    public static final String ACC_SALES_INCOME = "400000";
    public static final String ACC_EXPENSE = "600000";
    public static final String ACC_DEPRECIATION = "650000";
    public static final String ACC_FIXED_ASSET = "151000";
    public static final String ACC_ACCUM_DEPRECIATION = "151100";
    public static final String ACC_BANK = "101401";
    public static final String ACC_CASH = "101405";
    public static final String ACC_OUTSTANDING_RECEIPTS = "101403";
    public static final String ACC_OUTSTANDING_PAYMENTS = "101404";
    public static final String ACC_COGS = "500000";
    public static final String ACC_STOCK = "110100";
    public static final String ACC_CREDIT_CARD = "201100";

    private final AccountRepository accountRepository;
    private final JournalRepository journalRepository;
    private final JournalEntryRepository entryRepository;
    private final JournalEntryLineRepository lineRepository;
    private final PaymentRepository paymentRepository;
    private final PartnerRepository partnerRepository;
    private final CompanySettingsRepository settingsRepository;
    private final ListQueryService listQueryService;
    private final AccountingPeriodService accountingPeriodService;

    private static final List<String> RECONCILEABLE_CODES = List.of("121000", "211000");

    public AccountingService(AccountRepository accountRepository,
                             JournalRepository journalRepository,
                             JournalEntryRepository entryRepository,
                             JournalEntryLineRepository lineRepository,
                             PaymentRepository paymentRepository,
                             PartnerRepository partnerRepository,
                             CompanySettingsRepository settingsRepository,
                             ListQueryService listQueryService,
                             AccountingPeriodService accountingPeriodService) {
        this.accountRepository = accountRepository;
        this.journalRepository = journalRepository;
        this.entryRepository = entryRepository;
        this.lineRepository = lineRepository;
        this.paymentRepository = paymentRepository;
        this.partnerRepository = partnerRepository;
        this.settingsRepository = settingsRepository;
        this.listQueryService = listQueryService;
        this.accountingPeriodService = accountingPeriodService;
    }

    // ----- lookups -----

    @Cacheable(cacheNames = RedisCacheConfig.ACCOUNTS, key = "'code:' + #code")
    public Account account(String code) {
        return accountRepository.findByCode(code)
                .orElseThrow(() -> new NotFoundException("Account not found: " + code));
    }

    public Account accountById(Long id) {
        return accountRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Account not found: " + id));
    }

    public Journal journalByType(String type) {
        return journalRepository.findFirstByType(type)
                .orElseThrow(() -> new NotFoundException("Journal not found for type: " + type));
    }

    /** Partner receivable account, or default AR (Odoo property_account_receivable). */
    public Account receivableAccount(Partner partner) {
        if (partner != null && partner.getAccountReceivable() != null) {
            return partner.getAccountReceivable();
        }
        return account(ACC_RECEIVABLE);
    }

    /** Partner payable account, or default AP (Odoo property_account_payable). */
    public Account payableAccount(Partner partner) {
        if (partner != null && partner.getAccountPayable() != null) {
            return partner.getAccountPayable();
        }
        return account(ACC_PAYABLE);
    }

    /** Liquidity account from journal default, else Bank/Cash by journal type. */
    public Account liquidityAccount(Journal journal) {
        if (journal != null && journal.getDefaultAccount() != null) {
            return journal.getDefaultAccount();
        }
        if (journal != null && "CASH".equals(journal.getType())) {
            return account(ACC_CASH);
        }
        return account(ACC_BANK);
    }

    /** Uses explicit allow-reconciliation flag; falls back to type for legacy rows. */
    public boolean isReconcileable(Account a) {
        if (a == null) return false;
        if (a.isAllowReconciliation()) return true;
        if (RECONCILEABLE_CODES.contains(a.getCode())) return true;
        String name = a.getName() != null ? a.getName().toLowerCase() : "";
        if (name.contains("tax")) return false;
        String type = a.getType();
        return "Receivable".equalsIgnoreCase(type) || "Payable".equalsIgnoreCase(type);
    }

    // ----- posting -----

    public JournalEntryLine line(Account account, Partner partner, String label, BigDecimal debit, BigDecimal credit) {
        JournalEntryLine l = new JournalEntryLine();
        l.setAccount(account);
        l.setPartner(partner);
        l.setLabel(label);
        l.setDebit(debit == null ? BigDecimal.ZERO : debit);
        l.setCredit(credit == null ? BigDecimal.ZERO : credit);
        return l;
    }

    @Transactional
    public JournalEntry postEntry(Journal journal, LocalDate date, String reference, List<JournalEntryLine> lines) {
        return postEntryWithLockCheck(journal, date, reference, lines);
    }

    @Transactional
    public JournalEntry postEntryWithLockCheck(Journal journal, LocalDate date, String reference, List<JournalEntryLine> lines) {
        LocalDate entryDate = date == null ? LocalDate.now() : date;
        assertNotLocked(entryDate);

        BigDecimal totalDebit = lines.stream().map(JournalEntryLine::getDebit).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalCredit = lines.stream().map(JournalEntryLine::getCredit).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (totalDebit.compareTo(totalCredit) != 0) {
            throw new BadRequestException("Journal entry is not balanced: debit=" + totalDebit + " credit=" + totalCredit);
        }

        for (JournalEntryLine l : lines) {
            if (isReconcileable(l.getAccount()) && l.getAmountResidual().signum() == 0) {
                BigDecimal residual = l.getDebit().subtract(l.getCredit()).abs();
                l.setAmountResidual(residual);
                l.setReconciled(residual.signum() == 0);
            } else if (!isReconcileable(l.getAccount()) && !l.isReconciled()) {
                l.setAmountResidual(BigDecimal.ZERO);
                l.setReconciled(true);
            }
        }

        JournalEntry entry = new JournalEntry();
        entry.setJournal(journal);
        entry.setEntryDate(entryDate);
        entry.setReference(reference);
        entry.setState("POSTED");
        for (JournalEntryLine l : lines) {
            entry.addLine(l);
        }
        JournalEntry saved = entryRepository.save(entry);
        saved.setEntryNumber(journal.getCode() + "/" + saved.getId());
        return entryRepository.save(saved);
    }

    public void assertNotLocked(LocalDate entryDate) {
        accountingPeriodService.assertDateOpen(entryDate);
        settingsRepository.findAll().stream().findFirst().ifPresent(s -> {
            if (entryDate == null) return;
            if (s.getLockDate() != null && !entryDate.isAfter(s.getLockDate())) {
                throw new BadRequestException("Cannot post: entry date is on or before lock date " + s.getLockDate());
            }
            if (s.getAdviserLockDate() != null && !entryDate.isAfter(s.getAdviserLockDate())) {
                throw new BadRequestException(
                        "Cannot post: entry date is on or before adviser lock date " + s.getAdviserLockDate());
            }
        });
    }

    // ----- journal entry queries -----

    @Transactional(readOnly = true)
    public List<JournalEntryDto> listEntries() {
        return entryRepository.findAllByOrderByIdDesc().stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ListResult<JournalEntryDto> listEntries(ListQueryParams query) {
        return listQueryService.query("JournalEntry", entryRepository, query, this::toDto);
    }

    @Transactional(readOnly = true)
    public JournalEntryDto getEntry(Long id) {
        return toDto(entryRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Journal entry not found: " + id)));
    }

    public JournalEntryDto toDto(JournalEntry e) {
        List<JournalEntryLineDto> lines = e.getLines().stream().map(l -> new JournalEntryLineDto(
                l.getId(),
                l.getAccount().getId(),
                l.getAccount().getCode(),
                l.getAccount().getName(),
                l.getPartner() != null ? l.getPartner().getId() : null,
                l.getPartner() != null ? l.getPartner().getName() : null,
                l.getLabel(),
                l.getDebit(),
                l.getCredit(),
                l.isReconciled(),
                l.getAmountResidual(),
                e.getId(),
                e.getEntryNumber(),
                e.getEntryDate(),
                e.getJournal().getName()
        )).collect(Collectors.toList());
        return new JournalEntryDto(
                e.getId(), e.getEntryNumber(), e.getJournal().getId(), e.getJournal().getName(),
                e.getEntryDate(), e.getReference(), e.getState(), lines);
    }

    // ----- payments -----

    @Transactional(readOnly = true)
    public List<PaymentDto> listPayments() {
        return paymentRepository.findAllByOrderByIdDesc().stream()
                .map(this::toDto).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ListResult<PaymentDto> listPayments(ListQueryParams query) {
        return listQueryService.query("Payment", paymentRepository, query, this::toDto);
    }

    @Transactional
    public PaymentDto createPayment(PaymentDto dto) {
        if (dto.amount() == null || dto.amount().signum() <= 0) {
            throw new BadRequestException("Payment amount must be positive");
        }
        if (dto.paymentType() == null || !(dto.paymentType().equals("INBOUND") || dto.paymentType().equals("OUTBOUND"))) {
            throw new BadRequestException("paymentType must be INBOUND or OUTBOUND");
        }

        Journal journal = dto.journalId() != null
                ? journalRepository.findById(dto.journalId())
                    .orElseThrow(() -> new NotFoundException("Journal not found: " + dto.journalId()))
                : journalByType("BANK");

        Partner partner = dto.partnerId() != null
                ? partnerRepository.findById(dto.partnerId())
                    .orElseThrow(() -> new NotFoundException("Partner not found: " + dto.partnerId()))
                : null;

        boolean asDraft = Boolean.TRUE.equals(dto.draft())
                || "DRAFT".equalsIgnoreCase(dto.state());

        Payment payment = new Payment();
        payment.setJournal(journal);
        payment.setPartner(partner);
        payment.setAmount(dto.amount());
        payment.setPaymentDate(dto.paymentDate() == null ? LocalDate.now() : dto.paymentDate());
        payment.setPaymentType(dto.paymentType());
        payment.setMemo(dto.memo());
        payment.setCustomerInvoiceId(dto.customerInvoiceId());
        payment.setVendorBillId(dto.vendorBillId());
        payment.setPaymentMethod(dto.paymentMethod() != null ? dto.paymentMethod() : "Manual Payment");
        payment.setBankAccountLabel(dto.bankAccountLabel());
        payment.setState(asDraft ? "DRAFT" : "PAID");
        Payment saved = paymentRepository.save(payment);

        if (asDraft) {
            return toDto(saved);
        }
        return postPaymentAccounting(saved, dto.reconcileAgainstEntryId());
    }

    @Transactional(readOnly = true)
    public PaymentDto getPayment(Long id) {
        return toDto(paymentRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Payment not found: " + id)));
    }

    @Transactional
    public PaymentDto updateDraftPayment(Long id, PaymentDto dto) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Payment not found: " + id));
        if (!"DRAFT".equals(payment.getState())) {
            throw new BadRequestException("Only draft payments can be edited");
        }
        if (dto.amount() != null) {
            if (dto.amount().signum() <= 0) throw new BadRequestException("Payment amount must be positive");
            payment.setAmount(dto.amount());
        }
        if (dto.paymentDate() != null) payment.setPaymentDate(dto.paymentDate());
        if (dto.memo() != null) payment.setMemo(dto.memo());
        if (dto.paymentMethod() != null) payment.setPaymentMethod(dto.paymentMethod());
        if (dto.bankAccountLabel() != null) payment.setBankAccountLabel(dto.bankAccountLabel());
        if (dto.paymentType() != null) payment.setPaymentType(dto.paymentType());
        if (dto.journalId() != null) {
            payment.setJournal(journalRepository.findById(dto.journalId())
                    .orElseThrow(() -> new NotFoundException("Journal not found")));
        }
        if (dto.partnerId() != null) {
            payment.setPartner(partnerRepository.findById(dto.partnerId())
                    .orElseThrow(() -> new NotFoundException("Partner not found")));
        } else if (dto.partnerId() == null && dto.partnerName() == null && Boolean.TRUE.equals(dto.draft())) {
            // keep existing
        }
        return toDto(paymentRepository.save(payment));
    }

    @Transactional
    public PaymentDto confirmPayment(Long id) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Payment not found: " + id));
        if (!"DRAFT".equals(payment.getState())) {
            throw new BadRequestException("Only draft payments can be confirmed");
        }
        if (payment.getAmount() == null || payment.getAmount().signum() <= 0) {
            throw new BadRequestException("Payment amount must be positive");
        }
        payment.setState("IN_PROCESS");
        paymentRepository.save(payment);
        postPaymentAccounting(payment, null);
        // After posting journal, mark paid (Odoo: In Process → Paid)
        payment.setState("PAID");
        return toDto(paymentRepository.save(payment));
    }

    @Transactional
    public void deleteDraftPayment(Long id) {
        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Payment not found: " + id));
        if (!"DRAFT".equals(payment.getState()) && !"CANCELLED".equals(payment.getState())) {
            throw new BadRequestException("Only draft or cancelled payments can be deleted");
        }
        paymentRepository.delete(payment);
    }

    private PaymentDto postPaymentAccounting(Payment payment, Long reconcileAgainstEntryId) {
        Journal journal = payment.getJournal() != null ? payment.getJournal() : journalByType("BANK");
        Partner partner = payment.getPartner();
        Account bankOrCash = liquidityAccount(journal);
        Account receivable = receivableAccount(partner);
        Account payable = payableAccount(partner);
        String ref = "Payment #" + payment.getId();
        String reconcileAccount;
        JournalEntry paymentEntry;

        if ("INBOUND".equals(payment.getPaymentType()) && payment.getVendorBillId() != null) {
            // Vendor credit-note refund: receive cash, clear AP debit residual
            reconcileAccount = payable.getCode();
            paymentEntry = postEntry(journal, payment.getPaymentDate(), ref, List.of(
                    line(bankOrCash, partner, payment.getMemo(), payment.getAmount(), BigDecimal.ZERO),
                    line(payable, partner, payment.getMemo(), BigDecimal.ZERO, payment.getAmount())
            ));
        } else if ("INBOUND".equals(payment.getPaymentType())) {
            // Customer payment: DR Bank, CR AR
            reconcileAccount = receivable.getCode();
            paymentEntry = postEntry(journal, payment.getPaymentDate(), ref, List.of(
                    line(bankOrCash, partner, payment.getMemo(), payment.getAmount(), BigDecimal.ZERO),
                    line(receivable, partner, payment.getMemo(), BigDecimal.ZERO, payment.getAmount())
            ));
        } else if (payment.getCustomerInvoiceId() != null) {
            // Customer refund against credit note: DR AR, CR Bank
            reconcileAccount = receivable.getCode();
            paymentEntry = postEntry(journal, payment.getPaymentDate(), ref, List.of(
                    line(receivable, partner, payment.getMemo(), payment.getAmount(), BigDecimal.ZERO),
                    line(bankOrCash, partner, payment.getMemo(), BigDecimal.ZERO, payment.getAmount())
            ));
        } else {
            // Vendor bill payment: DR AP, CR Bank
            reconcileAccount = payable.getCode();
            paymentEntry = postEntry(journal, payment.getPaymentDate(), ref, List.of(
                    line(payable, partner, payment.getMemo(), payment.getAmount(), BigDecimal.ZERO),
                    line(bankOrCash, partner, payment.getMemo(), BigDecimal.ZERO, payment.getAmount())
            ));
        }

        if (partner != null) {
            autoReconcile(paymentEntry, reconcileAccount, partner.getId(), payment.getAmount(),
                    reconcileAgainstEntryId);
        }
        if (!"PAID".equals(payment.getState()) && !"IN_PROCESS".equals(payment.getState())) {
            payment.setState("PAID");
            paymentRepository.save(payment);
        }
        return toDto(payment);
    }

    /**
     * Match payment AR/AP line against open invoice/bill lines (Odoo reconciliation).
     * When preferEntryId is set, reconcile that document's lines first.
     */
    @Transactional
    public void autoReconcile(JournalEntry paymentEntry, String accountCode, Long partnerId,
                              BigDecimal amount, Long preferEntryId) {
        JournalEntryLine paymentLine = paymentEntry.getLines().stream()
                .filter(l -> accountCode.equals(l.getAccount().getCode()))
                .findFirst()
                .orElse(null);
        if (paymentLine == null || amount == null || amount.signum() <= 0) return;

        BigDecimal remaining = amount.min(paymentLine.getAmountResidual());
        List<JournalEntryLine> openItems = lineRepository.findOpenItemsByAccountAndPartner(accountCode, partnerId);

        if (preferEntryId != null) {
            openItems = openItems.stream()
                    .sorted((a, b) -> {
                        boolean ap = preferEntryId.equals(a.getEntry().getId());
                        boolean bp = preferEntryId.equals(b.getEntry().getId());
                        if (ap == bp) return 0;
                        return ap ? -1 : 1;
                    })
                    .collect(Collectors.toList());
        }

        for (JournalEntryLine open : openItems) {
            if (open.getId().equals(paymentLine.getId())) continue;
            boolean complementary =
                    (paymentLine.getCredit().signum() > 0 && open.getDebit().signum() > 0)
                            || (paymentLine.getDebit().signum() > 0 && open.getCredit().signum() > 0);
            if (!complementary) continue;

            BigDecimal match = remaining.min(open.getAmountResidual()).min(paymentLine.getAmountResidual());
            if (match.signum() <= 0) break;

            applyResidual(open, match);
            applyResidual(paymentLine, match);
            lineRepository.save(open);
            remaining = remaining.subtract(match);
            if (remaining.signum() <= 0) break;
        }
        lineRepository.save(paymentLine);
    }

    private void applyResidual(JournalEntryLine line, BigDecimal amount) {
        BigDecimal newResidual = line.getAmountResidual().subtract(amount).max(BigDecimal.ZERO);
        line.setAmountResidual(newResidual);
        line.setReconciled(newResidual.signum() == 0);
    }

    public PaymentDto toDto(Payment p) {
        return new PaymentDto(
                p.getId(),
                p.getPartner() != null ? p.getPartner().getId() : null,
                p.getPartner() != null ? p.getPartner().getName() : null,
                p.getJournal() != null ? p.getJournal().getId() : null,
                p.getJournal() != null ? p.getJournal().getName() : null,
                p.getAmount(), p.getPaymentDate(), p.getPaymentType(), p.getMemo(),
                p.getCustomerInvoiceId(), p.getVendorBillId(), null,
                p.getState(), p.getPaymentMethod(), p.getBankAccountLabel(), null);
    }

    @Transactional(readOnly = true)
    public BigDecimal sumPaidForInvoice(Long invoiceId) {
        return paymentRepository.findByCustomerInvoiceId(invoiceId).stream()
                .filter(p -> !"DRAFT".equals(p.getState()))
                .map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    @Transactional(readOnly = true)
    public BigDecimal sumPaidForBill(Long billId) {
        return paymentRepository.findByVendorBillId(billId).stream()
                .filter(p -> !"DRAFT".equals(p.getState()))
                .map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * Unlink and delete a posted journal entry (used when resetting invoice/bill to draft).
     */
    @Transactional
    public void deletePostedEntry(Long entryId) {
        if (entryId == null) return;
        JournalEntry entry = entryRepository.findById(entryId)
                .orElse(null);
        if (entry == null) return;
        assertNotLocked(entry.getEntryDate());
        // Block delete if any reconcileable line still has reduced residual from a payment match
        // (payments linked separately are checked by caller)
        for (JournalEntryLine line : entry.getLines()) {
            if (isReconcileable(line.getAccount())) {
                BigDecimal original = line.getDebit().subtract(line.getCredit()).abs();
                if (line.getAmountResidual().compareTo(original) < 0 && !line.isReconciled()) {
                    throw new BadRequestException(
                            "Cannot reset: journal items are partially reconciled. Cancel related payments first.");
                }
                if (line.isReconciled() && original.signum() > 0) {
                    throw new BadRequestException(
                            "Cannot reset: journal items are reconciled. Cancel related payments first.");
                }
            }
        }
        entryRepository.delete(entry);
    }
}
