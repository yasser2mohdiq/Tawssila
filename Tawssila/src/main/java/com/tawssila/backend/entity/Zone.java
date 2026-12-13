package com.tawssila.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import com.tawssila.backend.enums.NiveauDistance;

@Entity
@Table(name = "zones")
@Getter @Setter @NoArgsConstructor
public class Zone {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String nom;

    @Column(length = 120)
    private String region;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private NiveauDistance niveauDistance;

    @Column(nullable = false)
    private BigDecimal tarifBase;

    @Column(precision = 10, scale = 2)
    private BigDecimal prixParKm;
}
