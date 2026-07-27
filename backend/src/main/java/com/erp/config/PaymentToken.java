package com.erp.config;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "payment_tokens")
@Getter @Setter
public class PaymentToken {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "partner_name", nullable = false) private String partnerName;
    @Column(nullable = false) private String provider;
    @Column(name = "token_ref") private String tokenRef;
    @Column(name = "payment_method") private String paymentMethod;
    private boolean active = true;
}
