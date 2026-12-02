package com.tawssila.backend.dto;

import java.time.Instant;

public record AvisResponse(
        Long id,
        Long commandeId,
        String clientNom,
        Integer note,
        String commentaire,
        Instant createdAt
) {
}
