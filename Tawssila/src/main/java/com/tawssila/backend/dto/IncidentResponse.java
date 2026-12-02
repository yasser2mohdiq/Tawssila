package com.tawssila.backend.dto;

import com.tawssila.backend.enums.TypeIncident;

import java.time.Instant;
import java.time.LocalDate;

public record IncidentResponse(
        Long id,
        Long commandeId,
        String livreurNom,
        TypeIncident type,
        String description,
        LocalDate reprogrammeLe,
        Instant createdAt
) {
}
