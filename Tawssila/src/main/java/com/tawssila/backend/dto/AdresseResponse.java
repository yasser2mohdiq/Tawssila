package com.tawssila.backend.dto;

public record AdresseResponse(
        Long id,
        String libelle,
        String rue,
        String ville,
        String codePostal,
        boolean principale
) {
}
