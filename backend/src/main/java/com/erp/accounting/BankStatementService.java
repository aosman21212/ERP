package com.erp.accounting;

import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import com.erp.config.ConfigService;
import com.erp.config.ReconciliationModel;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
public class BankStatementService {

    private final BankStatementRepository statementRepository;
    private final JournalRepository journalRepository;
    private final JournalEntryLineRepository journalEntryLineRepository;
    private final ConfigService configService;

    public BankStatementService(BankStatementRepository statementRepository,
                                JournalRepository journalRepository,
                                JournalEntryLineRepository journalEntryLineRepository,
                                ConfigService configService) {
        this.statementRepository = statementRepository;
        this.journalRepository = journalRepository;
        this.journalEntryLineRepository = journalEntryLineRepository;
        this.configService = configService;
    }

    @Transactional(readOnly = true)
    public List<BankStatement> list() {
        return statementRepository.findAllByOrderByStatementDateDesc();
    }

    @Transactional
    public BankStatement create(BankStatement stmt) {
        stmt.setId(null);
        stmt.setJournal(journalRepository.findById(stmt.getJournal().getId())
                .orElseThrow(() -> new NotFoundException("Journal not found")));
        if (stmt.getLines() != null) {
            for (BankStatementLine line : stmt.getLines()) {
                line.setStatement(stmt);
            }
        }
        return statementRepository.save(stmt);
    }

    /** CSV format: date,label,amount,reference */
    @Transactional
    public BankStatement importCsv(Long journalId, String name, LocalDate statementDate,
                                   BigDecimal balanceStart, String csv) {
        BankStatement stmt = new BankStatement();
        stmt.setJournal(journalRepository.findById(journalId)
                .orElseThrow(() -> new NotFoundException("Journal not found")));
        stmt.setName(name);
        stmt.setStatementDate(statementDate);
        stmt.setBalanceStart(balanceStart != null ? balanceStart : BigDecimal.ZERO);
        List<BankStatementLine> lines = new ArrayList<>();
        for (String row : csv.split("\n")) {
            String trimmed = row.trim();
            if (trimmed.isEmpty() || trimmed.toLowerCase().startsWith("date")) continue;
            String[] parts = trimmed.split(",", -1);
            if (parts.length < 3) continue;
            BankStatementLine line = new BankStatementLine();
            line.setStatement(stmt);
            line.setLineDate(LocalDate.parse(parts[0].trim()));
            line.setLabel(parts.length > 1 ? parts[1].trim() : "");
            line.setAmount(new BigDecimal(parts[2].trim()));
            if (parts.length > 3) line.setReference(parts[3].trim());
            lines.add(line);
        }
        stmt.setLines(lines);
        BigDecimal end = balanceStart != null ? balanceStart : BigDecimal.ZERO;
        for (BankStatementLine l : lines) end = end.add(l.getAmount());
        stmt.setBalanceEnd(end);
        return statementRepository.save(stmt);
    }

    @Transactional
    public BankStatementLine reconcileLine(Long lineId, Long journalEntryLineId) {
        BankStatementLine stmtLine = statementRepository.findAll().stream()
                .flatMap(s -> s.getLines().stream())
                .filter(l -> l.getId().equals(lineId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Statement line not found"));
        JournalEntryLine jeLine = journalEntryLineRepository.findById(journalEntryLineId)
                .orElseThrow(() -> new NotFoundException("Journal item not found"));
        if (!jeLine.getAccount().isAllowReconciliation()) {
            throw new BadRequestException("Account does not allow reconciliation");
        }
        stmtLine.setJournalEntryLineId(journalEntryLineId);
        stmtLine.setReconciled(true);
        jeLine.setReconciled(true);
        jeLine.setAmountResidual(BigDecimal.ZERO);
        journalEntryLineRepository.save(jeLine);
        return statementRepository.save(stmtLine.getStatement()).getLines().stream()
                .filter(l -> l.getId().equals(lineId)).findFirst().orElse(stmtLine);
    }

    @Transactional(readOnly = true)
    public List<JournalEntryLine> suggestMatches(Long statementLineId) {
        BankStatementLine stmtLine = findLine(statementLineId);
        List<ReconciliationModel> models = configService.listReconciliationModels();
        Account filterAccount = models.isEmpty() || models.get(0).getAccount() == null
                ? null : models.get(0).getAccount();
        return journalEntryLineRepository.findAllWithDetails().stream()
                .filter(l -> "POSTED".equals(l.getEntry().getState()))
                .filter(l -> !l.isReconciled())
                .filter(l -> filterAccount == null || l.getAccount().getId().equals(filterAccount.getId()))
                .filter(l -> l.getDebit().subtract(l.getCredit()).abs()
                        .compareTo(stmtLine.getAmount().abs()) == 0)
                .limit(20)
                .toList();
    }

    private BankStatementLine findLine(Long id) {
        return statementRepository.findAll().stream()
                .flatMap(s -> s.getLines().stream())
                .filter(l -> l.getId().equals(id))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Statement line not found"));
    }
}
