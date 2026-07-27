package com.erp.accounting;

import com.erp.accounting.dto.PaymentDto;
import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class BatchPaymentService {

    private final BatchPaymentRepository repository;
    private final JournalRepository journalRepository;
    private final AccountingService accountingService;

    public BatchPaymentService(BatchPaymentRepository repository,
                               JournalRepository journalRepository,
                               AccountingService accountingService) {
        this.repository = repository;
        this.journalRepository = journalRepository;
        this.accountingService = accountingService;
    }

    @Transactional(readOnly = true)
    public List<BatchPayment> list() {
        return repository.findAllByOrderByIdDesc();
    }

    @Transactional
    public BatchPayment save(BatchPayment batch) {
        batch.setId(null);
        if (batch.getJournal() != null) {
            batch.setJournal(journalRepository.findById(batch.getJournal().getId())
                    .orElseThrow(() -> new NotFoundException("Journal not found")));
        }
        BigDecimal total = BigDecimal.ZERO;
        if (batch.getLines() != null) {
            for (BatchPaymentLine line : batch.getLines()) {
                line.setBatch(batch);
                total = total.add(line.getAmount());
            }
        }
        batch.setAmountTotal(total);
        BatchPayment saved = repository.save(batch);
        saved.setName("BATCH" + String.format("%05d", saved.getId()));
        return repository.save(saved);
    }

    @Transactional
    public BatchPayment confirm(Long id) {
        BatchPayment batch = repository.findById(id)
                .orElseThrow(() -> new NotFoundException("Batch payment not found"));
        if (!"DRAFT".equals(batch.getState())) {
            throw new BadRequestException("Batch already confirmed");
        }
        for (BatchPaymentLine line : batch.getLines()) {
            PaymentDto payment = accountingService.createPayment(new PaymentDto(
                    null, line.getPartnerId(), null,
                    batch.getJournal() != null ? batch.getJournal().getId() : null, null,
                    line.getAmount(), batch.getPaymentDate(), batch.getPaymentType(),
                    "Batch " + batch.getName(),
                    line.getInvoiceId(), line.getBillId(), null));
            line.setPaymentId(payment.id());
        }
        batch.setState("CONFIRMED");
        return repository.save(batch);
    }
}
