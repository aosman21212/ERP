package com.erp.accounting;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "budget_lines")
@Getter
@Setter
public class BudgetLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "budget_id")
    @JsonIgnore
    private Budget budget;

    @ManyToOne(optional = false)
    @JoinColumn(name = "account_id")
    private Account account;

    @Column(name = "planned_amount", nullable = false)
    private BigDecimal plannedAmount = BigDecimal.ZERO;

    /** Accepts `accountId` in JSON in addition to nested `account`. */
    @JsonProperty("accountId")
    public void setAccountIdFromJson(Long accountId) {
        if (accountId == null) {
            return;
        }
        Account a = new Account();
        a.setId(accountId);
        this.account = a;
    }
}
