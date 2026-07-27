package com.erp.accounting;

import com.erp.accounting.dto.PaymentDto;
import com.erp.common.BadRequestException;
import com.erp.common.list.ListQueryService;
import com.erp.masterdata.Partner;
import com.erp.masterdata.PartnerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AccountingServicePaymentFlowsTest {

    @Mock private AccountRepository accountRepository;
    @Mock private JournalRepository journalRepository;
    @Mock private JournalEntryRepository entryRepository;
    @Mock private JournalEntryLineRepository lineRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private PartnerRepository partnerRepository;
    @Mock private CompanySettingsRepository settingsRepository;
    @Mock private ListQueryService listQueryService;
    @Mock private AccountingPeriodService accountingPeriodService;

    private AccountingService service;

    @BeforeEach
    void setUp() {
        service = new AccountingService(
                accountRepository,
                journalRepository,
                entryRepository,
                lineRepository,
                paymentRepository,
                partnerRepository,
                settingsRepository,
                listQueryService,
                accountingPeriodService);
    }

    @Test
    void customerPayments_inboundPostsDrBankCrReceivable() {
        Journal journal = new Journal();
        journal.setId(2L);
        journal.setType("BANK");
        Account bank = new Account();
        bank.setId(11L);
        bank.setCode(AccountingService.ACC_BANK);
        bank.setName("Bank");
        bank.setType("Bank and Cash");
        journal.setDefaultAccount(bank);
        when(journalRepository.findById(2L)).thenReturn(Optional.of(journal));

        Partner partner = new Partner();
        partner.setId(33L);
        when(partnerRepository.findById(33L)).thenReturn(Optional.of(partner));

        Account receivable = new Account();
        receivable.setCode(AccountingService.ACC_RECEIVABLE);
        receivable.setType("Receivable");
        receivable.setAllowReconciliation(true);
        Account payable = new Account();
        payable.setCode(AccountingService.ACC_PAYABLE);
        payable.setType("Payable");
        payable.setAllowReconciliation(true);
        when(accountRepository.findByCode(AccountingService.ACC_RECEIVABLE)).thenReturn(Optional.of(receivable));
        when(accountRepository.findByCode(AccountingService.ACC_PAYABLE)).thenReturn(Optional.of(payable));

        when(paymentRepository.save(any(Payment.class)))
                .thenAnswer(inv -> {
                    Payment p = inv.getArgument(0);
                    if (p.getId() == null) p.setId(1L);
                    return p;
                });
        when(entryRepository.save(any(JournalEntry.class)))
                .thenAnswer(inv -> {
                    JournalEntry e = inv.getArgument(0);
                    if (e.getId() == null) e.setId(99L);
                    return e;
                });
        when(lineRepository.findOpenItemsByAccountAndPartner(any(String.class), any(Long.class))).thenReturn(List.of());

        PaymentDto result = service.createPayment(new PaymentDto(
                null, 33L, null, 2L, null, new BigDecimal("100.00"),
                LocalDate.of(2026, 7, 27), "INBOUND", "Customer payment",
                77L, null, null, null, null, null, false));

        assertThat(result.state()).isEqualTo("PAID");

        ArgumentCaptor<JournalEntry> entryCaptor = ArgumentCaptor.forClass(JournalEntry.class);
        verify(entryRepository, atLeastOnce()).save(entryCaptor.capture());
        JournalEntry posted = entryCaptor.getAllValues().get(0);
        assertThat(posted.getLines()).hasSize(2);
        assertThat(posted.getLines().get(0).getDebit()).isEqualByComparingTo("100.00");
        assertThat(posted.getLines().get(1).getCredit()).isEqualByComparingTo("100.00");
    }

    @Test
    void vendorPayments_outboundPostsDrPayableCrBank() {
        Journal journal = new Journal();
        journal.setId(2L);
        journal.setType("BANK");
        Account bank = new Account();
        bank.setId(11L);
        bank.setCode(AccountingService.ACC_BANK);
        bank.setName("Bank");
        bank.setType("Bank and Cash");
        journal.setDefaultAccount(bank);
        when(journalRepository.findById(2L)).thenReturn(Optional.of(journal));

        Partner partner = new Partner();
        partner.setId(44L);
        when(partnerRepository.findById(44L)).thenReturn(Optional.of(partner));

        Account payable = new Account();
        payable.setCode(AccountingService.ACC_PAYABLE);
        payable.setType("Payable");
        payable.setAllowReconciliation(true);
        Account receivable = new Account();
        receivable.setCode(AccountingService.ACC_RECEIVABLE);
        receivable.setType("Receivable");
        receivable.setAllowReconciliation(true);
        when(accountRepository.findByCode(AccountingService.ACC_PAYABLE)).thenReturn(Optional.of(payable));
        when(accountRepository.findByCode(AccountingService.ACC_RECEIVABLE)).thenReturn(Optional.of(receivable));

        when(paymentRepository.save(any(Payment.class)))
                .thenAnswer(inv -> {
                    Payment p = inv.getArgument(0);
                    if (p.getId() == null) p.setId(2L);
                    return p;
                });
        when(entryRepository.save(any(JournalEntry.class)))
                .thenAnswer(inv -> {
                    JournalEntry e = inv.getArgument(0);
                    if (e.getId() == null) e.setId(100L);
                    return e;
                });
        when(lineRepository.findOpenItemsByAccountAndPartner(any(String.class), any(Long.class))).thenReturn(List.of());

        PaymentDto result = service.createPayment(new PaymentDto(
                null, 44L, null, 2L, null, new BigDecimal("60.00"),
                LocalDate.of(2026, 7, 27), "OUTBOUND", "Vendor bill payment",
                null, 88L, null, null, null, null, false));

        assertThat(result.state()).isEqualTo("PAID");
    }

    @Test
    void customerPayments_rejectsInvalidPaymentType() {
        assertThatThrownBy(() -> service.createPayment(new PaymentDto(
                null, null, null, null, null, new BigDecimal("10.00"),
                LocalDate.now(), "WIRE", "invalid", null, null, null,
                null, null, null, false)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("paymentType must be INBOUND or OUTBOUND");
    }
}
