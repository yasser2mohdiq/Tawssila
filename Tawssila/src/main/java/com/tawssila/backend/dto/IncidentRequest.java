package com.tawssila.backend.dto;

import com.tawssila.backend.enums.TypeIncident;
import jakarta.validation.constraints.NotNull;

public record IncidentRequest(
        @NotNull TypeIncident type,
        String description
) {
}
