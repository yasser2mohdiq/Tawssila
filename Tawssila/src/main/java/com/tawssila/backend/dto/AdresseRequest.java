package com.tawssila.backend.dto;

import jakarta.validation.constraints.NotBlank;

public record AdresseRequest(
        String libelle,
        @NotBlank String rue,
        @NotBlank String ville,
        String codePostal,
        boolean principale
) {
}
