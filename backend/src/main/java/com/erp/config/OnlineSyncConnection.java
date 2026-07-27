package com.erp.config;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "online_sync_connections")
@Getter @Setter
public class OnlineSyncConnection {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(nullable = false) private String provider;
    @Column(name = "account_number") private String accountNumber;
    private boolean active = true;
    @Column(name = "last_sync_at") private Instant lastSyncAt;
}
