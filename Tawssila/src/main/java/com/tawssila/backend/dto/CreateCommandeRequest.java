package com.tawssila.backend.dto;

import com.tawssila.backend.enums.ModePaiement;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public record CreateCommandeRequest(
        @NotNull Long zoneId,
        @NotBlank String adresseDepart,
        @NotBlank String adresseArrivee,
        String description,
        ModePaiement modePaiement,
        @DecimalMin(value = "0.0", inclusive = false)
        BigDecimal distanceKm,
        @DecimalMin(value = "0.0", inclusive = false)
        BigDecimal poids
) {
}
