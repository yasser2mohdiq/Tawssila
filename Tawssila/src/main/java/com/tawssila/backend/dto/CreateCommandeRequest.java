package com.tawssila.backend.dto;

import com.tawssila.backend.enums.ModePaiement;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateCommandeRequest(
        @NotNull Long zoneId,
        @NotBlank String adresseDepart,
        @NotBlank String adresseArrivee,
        String description,
        ModePaiement modePaiement
) {
}
