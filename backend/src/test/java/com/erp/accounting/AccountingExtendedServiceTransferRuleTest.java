package com.erp.accounting;

import com.erp.accounting.dto.JournalEntryDto;
import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import com.erp.config.AssetModelRepository;
import com.erp.config.BankAccountRepository;
import com.erp.config.PaymentProviderRepository;
import com.erp.masterdata.CurrencyRepository;
import com.erp.masterdata.PartnerRepository;
import com.erp.masterdata.TaxRepository;
import com.erp.sales.CustomerInvoiceRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AccountingExtendedServiceTransferRuleTest {

    @Mock private CompanySettingsRepository settingsRepository;
    @Mock private JournalRepository journalRepository;
    @Mock private JournalEntryLineRepository lineRepository;
    @Mock private AccountRepository accountRepository;
    @Mock private PartnerRepository partnerRepository;
    @Mock private AnalyticAccountRepository analyticAccountRepository;
    @Mock private AnalyticLineRepository analyticLineRepository;
    @Mock private BudgetRepository budgetRepository;
    @Mock private AssetRepository assetRepository;
    @Mock private TransferRuleRepository transferRuleRepository;
    @Mock private AssetModelRepository assetModelRepository;
    @Mock private AccountingService accountingService;
    @Mock private BankAccountRepository bankAccountRepository;
    @Mock private TaxRepository taxRepository;
    @Mock private CustomerInvoiceRepository customerInvoiceRepository;
    @Mock private PaymentProviderRepository paymentProviderRepository;
    @Mock private CurrencyRepository currencyRepository;

    private AccountingExtendedService service;

    @BeforeEach
    void setUp() {
        service = new AccountingExtendedService(
                settingsRepository,
                journalRepository,
                lineRepository,
                accountRepository,
                partnerRepository,
                analyticAccountRepository,
                analyticLineRepository,
                budgetRepository,
                assetRepository,
                transferRuleRepository,
                assetModelRepository,
                accountingService,
                bankAccountRepository,
                taxRepository,
                customerInvoiceRepository,
                paymentProviderRepository,
                currencyRepository);
    }

    @Test
    void runTransferRule_postsEntryWithExpectedState() {
        Journal journal = new Journal();
        journal.setId(2L);
        Account source = new Account();
        source.setId(10L);
        Account dest = new Account();
        dest.setId(11L);

        TransferRule rule = new TransferRule();
        rule.setId(5L);
        rule.setName("Sweep");
        rule.setJournal(journal);
        rule.setSourceAccount(source);
        rule.setDestAccount(dest);
        rule.setAmount(new BigDecimal("150.00"));
        rule.setActive(true);

        JournalEntryLine debit = new JournalEntryLine();
        JournalEntryLine credit = new JournalEntryLine();
        JournalEntry entry = new JournalEntry();
        entry.setId(99L);

        JournalEntryDto dto = new JournalEntryDto(
                99L, "GEN/99", 2L, "General", LocalDate.now(), "Transfer: Sweep", "POSTED", List.of());

        when(transferRuleRepository.findById(5L)).thenReturn(Optional.of(rule));
        when(accountingService.line(dest, null, "Sweep", new BigDecimal("150.00"), BigDecimal.ZERO)).thenReturn(debit);
        when(accountingService.line(source, null, "Sweep", BigDecimal.ZERO, new BigDecimal("150.00"))).thenReturn(credit);
        when(accountingService.postEntryWithLockCheck(
                any(Journal.class),
                any(LocalDate.class),
                any(String.class),
                org.mockito.ArgumentMatchers.<List<JournalEntryLine>>any()))
                .thenReturn(entry);
        when(accountingService.toDto(entry)).thenReturn(dto);

        JournalEntryDto result = service.runTransferRule(5L);
        assertThat(result.state()).isEqualTo("POSTED");
        assertThat(result.reference()).isEqualTo("Transfer: Sweep");
    }

    @Test
    void runTransferRule_rejectsInactiveRule() {
        TransferRule rule = new TransferRule();
        rule.setActive(false);
        when(transferRuleRepository.findById(5L)).thenReturn(Optional.of(rule));

        assertThatThrownBy(() -> service.runTransferRule(5L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("inactive");
    }

    @Test
    void runTransferRule_rejectsMissingAmount() {
        TransferRule rule = new TransferRule();
        rule.setActive(true);
        rule.setAmount(BigDecimal.ZERO);
        when(transferRuleRepository.findById(5L)).thenReturn(Optional.of(rule));

        assertThatThrownBy(() -> service.runTransferRule(5L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("fixed amount");
    }

    @Test
    void runTransferRule_throwsWhenRuleNotFound() {
        when(transferRuleRepository.findById(404L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.runTransferRule(404L))
                .isInstanceOf(NotFoundException.class)
                .hasMessageContaining("Transfer rule not found");
    }
}
