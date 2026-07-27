package com.erp.masterdata;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "partner_contacts")
@Getter
@Setter
public class PartnerContact {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "partner_id")
    private Partner partner;

    @Column(nullable = false)
    private String name;

    private String type = "Contact";
    private String email;
    private String phone;
    private String street;
    private String city;
}
