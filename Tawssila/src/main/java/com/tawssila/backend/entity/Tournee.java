package com.tawssila.backend.entity;

import com.tawssila.backend.enums.StatutTournee;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "tournees")
@Getter
@Setter
@NoArgsConstructor
public class Tournee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "livreur_id", nullable = false)
    private Livreur livreur;

    @Column(nullable = false)
    private LocalDate date;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatutTournee statut = StatutTournee.PLANIFIEE;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "tournee_commandes",
            joinColumns = @JoinColumn(name = "tournee_id"),
            inverseJoinColumns = @JoinColumn(name = "commande_id")
    )
    private Set<Commande> commandes = new LinkedHashSet<>();

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
        if (statut == null) {
            statut = StatutTournee.PLANIFIEE;
        }
    }
}
