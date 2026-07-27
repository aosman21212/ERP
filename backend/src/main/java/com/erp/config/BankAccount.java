package com.erp.config;

import com.erp.accounting.Journal;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "bank_accounts")
@Getter @Setter
public class BankAccount {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(name = "account_number") private String accountNumber;
    @Column(name = "bank_name") private String bankName;
    private String iban;
    private String bic;
    @ManyToOne @JoinColumn(name = "journal_id") private Journal journal;
    @Column(nullable = false) private boolean active = true;
}
