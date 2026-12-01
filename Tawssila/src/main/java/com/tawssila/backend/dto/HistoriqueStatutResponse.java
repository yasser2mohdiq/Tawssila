package com.tawssila.backend.dto;

import com.tawssila.backend.enums.StatutCommande;

import java.time.Instant;

public record HistoriqueStatutResponse(
        Long id,
        StatutCommande statut,
        String commentaire,
        Instant createdAt
) {
}
