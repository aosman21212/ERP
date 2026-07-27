package com.erp.config;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "asset_models")
@Getter @Setter
public class AssetModel {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(name = "depreciation_months", nullable = false) private int depreciationMonths = 60;
    @Column(nullable = false) private String method = "LINEAR";
}
