package com.tawssila.backend.dto;

import com.tawssila.backend.enums.NiveauDistance;
import java.math.BigDecimal;

public record ZoneResponse(
        Long id,
        String nom,
        String region,
        NiveauDistance niveauDistance,
        BigDecimal tarifBase,
        BigDecimal prixParKm
) {
}
