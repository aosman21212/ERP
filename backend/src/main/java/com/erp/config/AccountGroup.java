package com.erp.config;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "account_groups")
@Getter @Setter
public class AccountGroup {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(name = "code_start") private String codeStart;
    @Column(name = "code_end") private String codeEnd;
}
