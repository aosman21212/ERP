package com.erp.masterdata;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "currencies")
@Getter
@Setter
public class Currency {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 3)
    private String code;
    @Column(nullable = false)
    private String name;
    private String symbol;
    @Column(nullable = false)
    private boolean active = true;
}
