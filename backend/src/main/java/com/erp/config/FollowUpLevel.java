package com.erp.config;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "follow_up_levels")
@Getter @Setter
public class FollowUpLevel {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(name = "delay_days", nullable = false) private int delayDays = 0;
    private String action;
}
