package com.erp.accounting;

import com.erp.accounting.dto.PaymentDto;
import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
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
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BatchPaymentServiceTest {

    @Mock private BatchPaymentRepository repository;
    @Mock private JournalRepository journalRepository;
    @Mock private AccountingService accountingService;

    private BatchPaymentService service;

    @BeforeEach
    void setUp() {
        service = new BatchPaymentService(repository, journalRepository, accountingService);
    }

    @Test
    void save_setsLineBackReferencesAndComputesTotal() {
        Journal journal = new Journal();
        journal.setId(3L);
        BatchPayment batch = new BatchPayment();
        batch.setJournal(journal);
        batch.setPaymentDate(LocalDate.of(2026, 7, 27));
        batch.setPaymentType("OUTBOUND");

        BatchPaymentLine line1 = new BatchPaymentLine();
        line1.setPartnerId(11L);
        line1.setAmount(new BigDecimal("100.00"));
        BatchPaymentLine line2 = new BatchPaymentLine();
        line2.setPartnerId(12L);
        line2.setAmount(new BigDecimal("250.00"));
        batch.setLines(List.of(line1, line2));

        when(journalRepository.findById(3L)).thenReturn(Optional.of(journal));
        when(repository.save(any(BatchPayment.class)))
                .thenAnswer(inv -> {
                    BatchPayment b = inv.getArgument(0);
                    if (b.getId() == null) {
                        b.setId(7L);
                    }
                    return b;
                });

        BatchPayment saved = service.save(batch);

        assertThat(saved.getAmountTotal()).isEqualByComparingTo("350.00");
        assertThat(saved.getName()).isEqualTo("BATCH00007");
        assertThat(line1.getBatch()).isSameAs(saved);
        assertThat(line2.getBatch()).isSameAs(saved);
    }

    @Test
    void confirm_createsPaymentForEachLineAndMarksBatchConfirmed() {
        BatchPayment batch = new BatchPayment();
        batch.setId(9L);
        batch.setName("BATCH00009");
        batch.setState("DRAFT");
        batch.setPaymentDate(LocalDate.of(2026, 7, 27));
        batch.setPaymentType("OUTBOUND");

        BatchPaymentLine line1 = new BatchPaymentLine();
        line1.setPartnerId(21L);
        line1.setAmount(new BigDecimal("80.00"));
        line1.setBillId(501L);
        BatchPaymentLine line2 = new BatchPaymentLine();
        line2.setPartnerId(22L);
        line2.setAmount(new BigDecimal("120.00"));
        line2.setBillId(502L);
        batch.setLines(List.of(line1, line2));

        when(repository.findById(9L)).thenReturn(Optional.of(batch));
        when(accountingService.createPayment(any(PaymentDto.class)))
                .thenReturn(new PaymentDto(
                        1001L, null, null, null, null, BigDecimal.ONE, LocalDate.now(),
                        "OUTBOUND", "", null, null, null, "PAID", "Manual Payment", null, false))
                .thenReturn(new PaymentDto(
                        1002L, null, null, null, null, BigDecimal.ONE, LocalDate.now(),
                        "OUTBOUND", "", null, null, null, "PAID", "Manual Payment", null, false));
        when(repository.save(any(BatchPayment.class))).thenAnswer(inv -> inv.getArgument(0));

        BatchPayment confirmed = service.confirm(9L);

        assertThat(confirmed.getState()).isEqualTo("CONFIRMED");
        assertThat(line1.getPaymentId()).isEqualTo(1001L);
        assertThat(line2.getPaymentId()).isEqualTo(1002L);

        ArgumentCaptor<PaymentDto> captor = ArgumentCaptor.forClass(PaymentDto.class);
        verify(accountingService, times(2)).createPayment(captor.capture());
        assertThat(captor.getAllValues()).extracting(PaymentDto::paymentType)
                .containsOnly("OUTBOUND");
    }

    @Test
    void confirm_rejectsAlreadyConfirmedBatch() {
        BatchPayment batch = new BatchPayment();
        batch.setState("CONFIRMED");
        when(repository.findById(7L)).thenReturn(Optional.of(batch));

        assertThatThrownBy(() -> service.confirm(7L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("already confirmed");
    }

    @Test
    void confirm_throwsWhenBatchMissing() {
        when(repository.findById(404L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.confirm(404L))
                .isInstanceOf(NotFoundException.class)
                .hasMessageContaining("Batch payment not found");
    }
}
