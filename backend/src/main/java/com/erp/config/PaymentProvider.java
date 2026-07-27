package com.erp.config;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "payment_providers")
@Getter @Setter
public class PaymentProvider {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(name = "provider_code") private String providerCode;
    @Column(nullable = false) private boolean enabled = false;
}
