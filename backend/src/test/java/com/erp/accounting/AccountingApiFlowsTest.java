package com.erp.accounting;

import com.erp.accounting.dto.JournalEntryDto;
import com.erp.accounting.dto.PaymentDto;
import com.erp.common.BadRequestException;
import com.erp.common.GlobalExceptionHandler;
import com.erp.common.list.ListQueryParser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AccountingApiFlowsTest {

    private AccountingService accountingService;
    private BatchPaymentService batchPaymentService;
    private BankStatementService bankStatementService;
    private AccountingExtendedService accountingExtendedService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        accountingService = mock(AccountingService.class);
        batchPaymentService = mock(BatchPaymentService.class);
        bankStatementService = mock(BankStatementService.class);
        accountingExtendedService = mock(AccountingExtendedService.class);

        AccountingController accountingController = new AccountingController(
                accountingService,
                mock(ListQueryParser.class));
        OdooPlanController odooPlanController = new OdooPlanController(
                bankStatementService,
                batchPaymentService,
                mock(DeferredScheduleService.class),
                mock(YearEndClosingService.class),
                mock(com.erp.masterdata.CurrencyService.class),
                mock(com.erp.masterdata.ProductRepository.class),
                mock(com.erp.config.FiscalPositionTaxMapService.class));
        AccountingManagementController managementController = new AccountingManagementController(accountingExtendedService);

        mockMvc = MockMvcBuilders.standaloneSetup(accountingController, odooPlanController, managementController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void customerPayments_createInboundPayment_returnsOkAndDelegates() throws Exception {
        PaymentDto response = new PaymentDto(
                10L, 22L, "Customer A", 5L, "Bank",
                new BigDecimal("100.00"), LocalDate.of(2026, 7, 27), "INBOUND", "Customer payment",
                77L, null, null, "PAID", "Manual Payment", null, false);
        when(accountingService.createPayment(any(PaymentDto.class))).thenReturn(response);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "partnerId": 22,
                                  "journalId": 5,
                                  "amount": 100.00,
                                  "paymentDate": "2026-07-27",
                                  "paymentType": "INBOUND",
                                  "memo": "Customer payment",
                                  "customerInvoiceId": 77
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentType").value("INBOUND"))
                .andExpect(jsonPath("$.customerInvoiceId").value(77));

        ArgumentCaptor<PaymentDto> captor = ArgumentCaptor.forClass(PaymentDto.class);
        verify(accountingService).createPayment(captor.capture());
        assertThat(captor.getValue().paymentType()).isEqualTo("INBOUND");
    }

    @Test
    void vendorPayments_createOutboundPayment_returnsOkAndDelegates() throws Exception {
        PaymentDto response = new PaymentDto(
                11L, 33L, "Vendor B", 5L, "Bank",
                new BigDecimal("250.00"), LocalDate.of(2026, 7, 27), "OUTBOUND", "Vendor payment",
                null, 88L, null, "PAID", "Manual Payment", null, false);
        when(accountingService.createPayment(any(PaymentDto.class))).thenReturn(response);

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "partnerId": 33,
                                  "journalId": 5,
                                  "amount": 250.00,
                                  "paymentDate": "2026-07-27",
                                  "paymentType": "OUTBOUND",
                                  "memo": "Vendor payment",
                                  "vendorBillId": 88
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentType").value("OUTBOUND"))
                .andExpect(jsonPath("$.vendorBillId").value(88));
    }

    @Test
    void batchPayments_confirmBatch_returnsConfirmedBatch() throws Exception {
        BatchPayment batch = new BatchPayment();
        batch.setId(7L);
        batch.setState("CONFIRMED");
        batch.setPaymentType("OUTBOUND");
        batch.setPaymentDate(LocalDate.of(2026, 7, 27));
        batch.setAmountTotal(new BigDecimal("350.00"));
        batch.setLines(List.of());
        when(batchPaymentService.confirm(7L)).thenReturn(batch);

        mockMvc.perform(post("/api/batch-payments/7/confirm"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(7))
                .andExpect(jsonPath("$.state").value("CONFIRMED"));
    }

    @Test
    void bankReconciliation_reconcileLine_returnsReconciledLine() throws Exception {
        BankStatementLine line = new BankStatementLine();
        line.setId(41L);
        line.setReconciled(true);
        line.setJournalEntryLineId(55L);
        line.setAmount(new BigDecimal("100.00"));
        when(bankStatementService.reconcileLine(41L, 55L)).thenReturn(line);

        mockMvc.perform(post("/api/bank-statements/lines/41/reconcile")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"journalEntryLineId\":55}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reconciled").value(true))
                .andExpect(jsonPath("$.journalEntryLineId").value(55));
    }

    @Test
    void automaticTransfers_runTransferRule_returnsPostedEntry() throws Exception {
        JournalEntryDto dto = new JournalEntryDto(
                91L, "BNK/91", 2L, "Bank", LocalDate.of(2026, 7, 27),
                "Transfer: Sweep", "POSTED", List.of());
        when(accountingExtendedService.runTransferRule(15L)).thenReturn(dto);

        mockMvc.perform(post("/api/transfer-rules/15/run"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(91))
                .andExpect(jsonPath("$.state").value("POSTED"));
    }

    @Test
    void customerPayments_invalidInput_isReturnedAsBadRequest() throws Exception {
        when(accountingService.createPayment(any(PaymentDto.class)))
                .thenThrow(new BadRequestException("Payment amount must be positive"));

        mockMvc.perform(post("/api/payments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "partnerId": 22,
                                  "journalId": 5,
                                  "amount": 0,
                                  "paymentDate": "2026-07-27",
                                  "paymentType": "INBOUND"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Payment amount must be positive"));
    }
}
