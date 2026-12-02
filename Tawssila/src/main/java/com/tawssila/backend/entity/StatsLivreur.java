package com.tawssila.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "stats_livreur")
@Getter
@Setter
@NoArgsConstructor
public class StatsLivreur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "livreur_id", nullable = false, unique = true)
    private Livreur livreur;

    @Column(nullable = false)
    private int totalLivraisons = 0;

    @Column(nullable = false)
    private int totalEchecs = 0;
}
