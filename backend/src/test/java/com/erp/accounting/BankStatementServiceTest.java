package com.erp.accounting;

import com.erp.common.BadRequestException;
import com.erp.common.NotFoundException;
import com.erp.config.ConfigService;
import com.erp.config.ReconciliationModel;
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
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BankStatementServiceTest {

    @Mock private BankStatementRepository statementRepository;
    @Mock private JournalRepository journalRepository;
    @Mock private JournalEntryLineRepository journalEntryLineRepository;
    @Mock private ConfigService configService;

    private BankStatementService service;

    @BeforeEach
    void setUp() {
        service = new BankStatementService(
                statementRepository, journalRepository, journalEntryLineRepository, configService);
    }

    @Test
    void importCsv_buildsStatementLinesAndBalanceEnd() {
        Journal journal = new Journal();
        journal.setId(4L);
        when(journalRepository.findById(4L)).thenReturn(Optional.of(journal));
        when(statementRepository.save(org.mockito.ArgumentMatchers.any(BankStatement.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        BankStatement statement = service.importCsv(
                4L,
                "ST-001",
                LocalDate.of(2026, 7, 27),
                new BigDecimal("1000.00"),
                "date,label,amount,reference\n2026-07-26,Receipt,200.00,R1\n2026-07-27,Fee,-50.00,R2");

        assertThat(statement.getLines()).hasSize(2);
        assertThat(statement.getBalanceEnd()).isEqualByComparingTo("1150.00");
    }

    @Test
    void reconcileLine_marksStatementAndJournalLineAsReconciled() {
        JournalEntryLine jeLine = new JournalEntryLine();
        Account account = new Account();
        account.setAllowReconciliation(true);
        jeLine.setId(55L);
        jeLine.setAccount(account);
        jeLine.setAmountResidual(new BigDecimal("100.00"));

        BankStatement statement = new BankStatement();
        BankStatementLine line = new BankStatementLine();
        line.setId(41L);
        line.setAmount(new BigDecimal("100.00"));
        line.setStatement(statement);
        statement.setLines(List.of(line));

        when(statementRepository.findAll()).thenReturn(List.of(statement));
        when(journalEntryLineRepository.findById(55L)).thenReturn(Optional.of(jeLine));
        when(journalEntryLineRepository.save(org.mockito.ArgumentMatchers.any(JournalEntryLine.class)))
                .thenAnswer(inv -> inv.getArgument(0));
        when(statementRepository.save(org.mockito.ArgumentMatchers.any(BankStatement.class)))
                .thenAnswer(inv -> inv.getArgument(0));

        BankStatementLine reconciled = service.reconcileLine(41L, 55L);
        assertThat(reconciled.isReconciled()).isTrue();
        assertThat(reconciled.getJournalEntryLineId()).isEqualTo(55L);
        assertThat(jeLine.isReconciled()).isTrue();
        assertThat(jeLine.getAmountResidual()).isEqualByComparingTo(BigDecimal.ZERO);
    }

    @Test
    void reconcileLine_rejectsNonReconcileableAccount() {
        JournalEntryLine jeLine = new JournalEntryLine();
        Account account = new Account();
        account.setAllowReconciliation(false);
        jeLine.setAccount(account);

        BankStatement statement = new BankStatement();
        BankStatementLine line = new BankStatementLine();
        line.setId(41L);
        line.setStatement(statement);
        statement.setLines(List.of(line));

        when(statementRepository.findAll()).thenReturn(List.of(statement));
        when(journalEntryLineRepository.findById(55L)).thenReturn(Optional.of(jeLine));

        assertThatThrownBy(() -> service.reconcileLine(41L, 55L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("does not allow reconciliation");
    }

    @Test
    void suggestMatches_filtersPostedOpenLinesByAmountAndConfiguredAccount() {
        Account filterAccount = new Account();
        filterAccount.setId(10L);
        ReconciliationModel model = new ReconciliationModel();
        model.setAccount(filterAccount);
        when(configService.listReconciliationModels()).thenReturn(List.of(model));

        BankStatementLine statementLine = new BankStatementLine();
        statementLine.setId(99L);
        statementLine.setAmount(new BigDecimal("200.00"));
        BankStatement statement = new BankStatement();
        statement.setLines(List.of(statementLine));
        statementLine.setStatement(statement);
        when(statementRepository.findAll()).thenReturn(List.of(statement));

        JournalEntry postedEntry = new JournalEntry();
        postedEntry.setState("POSTED");
        JournalEntry draftEntry = new JournalEntry();
        draftEntry.setState("DRAFT");

        JournalEntryLine match = new JournalEntryLine();
        match.setEntry(postedEntry);
        match.setAccount(filterAccount);
        match.setReconciled(false);
        match.setDebit(new BigDecimal("200.00"));
        match.setCredit(BigDecimal.ZERO);

        JournalEntryLine wrongState = new JournalEntryLine();
        wrongState.setEntry(draftEntry);
        wrongState.setAccount(filterAccount);
        wrongState.setReconciled(false);
        wrongState.setDebit(new BigDecimal("200.00"));
        wrongState.setCredit(BigDecimal.ZERO);

        when(journalEntryLineRepository.findAllWithDetails()).thenReturn(List.of(match, wrongState));

        List<JournalEntryLine> suggestions = service.suggestMatches(99L);
        assertThat(suggestions).containsExactly(match);
    }

    @Test
    void reconcileLine_throwsWhenStatementLineMissing() {
        when(statementRepository.findAll()).thenReturn(List.of());
        assertThatThrownBy(() -> service.reconcileLine(111L, 222L))
                .isInstanceOf(NotFoundException.class)
                .hasMessageContaining("Statement line not found");
    }
}
