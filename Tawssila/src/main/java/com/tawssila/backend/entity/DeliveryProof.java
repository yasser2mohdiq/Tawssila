package com.tawssila.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(name = "delivery_proofs")
@Getter
@Setter
@NoArgsConstructor
public class DeliveryProof {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "commande_id", nullable = false, unique = true)
    private Commande commande;

    @Column(nullable = false, length = 500)
    private String photoPath;

    @Column(nullable = false, length = 500)
    private String signaturePath;

    @Column(nullable = false, length = 32)
    private String photoContentType;

    @Column(nullable = false, length = 32)
    private String signatureContentType;

    @Column(nullable = false, updatable = false)
    private Instant uploadedAt;

    @jakarta.persistence.PrePersist
    void onCreate() {
        if (uploadedAt == null) uploadedAt = Instant.now();
    }
}
