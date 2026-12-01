package com.tawssila.backend.dto;

import com.tawssila.backend.enums.StatutTournee;

import java.time.LocalDate;
import java.util.List;

public record TourneeResponse(
        Long id,
        Long livreurId,
        String livreurNom,
        LocalDate date,
        StatutTournee statut,
        List<Long> commandeIds
) {
}
