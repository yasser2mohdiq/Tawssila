package com.tawssila.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "platform_settings")
@Getter
@Setter
@NoArgsConstructor
public class PlatformSettings {

    @Id
    private Long id;

    @Column(nullable = false, length = 120)
    private String platformName;

    @Column(length = 100)
    private String hubVille = "Casablanca";

    @Column(length = 254)
    private String supportEmail;

    @Column(length = 32)
    private String supportTelephone;

    @Column(length = 160)
    private String legalName;

    @Column(length = 300)
    private String legalAddress;

    @Column(length = 32)
    private String ice;

    @Column(length = 32)
    private String taxIdentifier;

    @Column(length = 32)
    private String tradeRegister;

    @Column(length = 32)
    private String vatIdentifier;

    @Column(nullable = false)
    private boolean inAppNotificationsEnabled = true;
}
