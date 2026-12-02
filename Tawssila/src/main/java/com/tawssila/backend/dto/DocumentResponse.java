package com.tawssila.backend.dto;

import java.time.Instant;

public record DocumentResponse(
        Long id,
        String type,
        String nomFichier,
        Instant uploadedAt
) {
}
