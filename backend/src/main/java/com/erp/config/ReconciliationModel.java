package com.erp.config;

import com.erp.accounting.Account;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "reconciliation_models")
@Getter @Setter
public class ReconciliationModel {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @ManyToOne @JoinColumn(name = "account_id") private Account account;
    @Column(name = "match_type", nullable = false) private String matchType = "INVOICE_MATCHING";
}
