package com.tawssila.backend.dto;

import com.tawssila.backend.enums.StatutCommande;

import java.time.Instant;
import java.util.List;

public record TrackingResponse(
        String trackingNumber,
        StatutCommande statut,
        String zoneNom,
        Instant creeLe,
        Instant assigneeLe,
        Instant demarreeLe,
        Instant livreeLe,
        Instant annuleeLe,
        List<HistoriqueStatutResponse> historique
) {
}
