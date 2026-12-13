package com.tawssila.backend.dto;

import com.tawssila.backend.enums.ModePaiement;
import com.tawssila.backend.enums.StatutCommande;
import com.tawssila.backend.enums.StatutPaiement;

import java.math.BigDecimal;
import java.time.Instant;

public record CommandeResponse(
        Long id,
        Long clientId,
        String clientNom,
        Long livreurId,
        String livreurNom,
        Long zoneId,
        String zoneNom,
        String adresseDepart,
        String adresseArrivee,
        String description,
        String trackingNumber,
        StatutCommande statut,
        BigDecimal tarif,
        BigDecimal distanceKm,
        BigDecimal poids,
        Instant creeLe,
        Instant assigneeLe,
        Instant demarreeLe,
        Instant livreeLe,
        Instant annuleeLe,
        ModePaiement modePaiement,
        StatutPaiement statutPaiement
) {
}
