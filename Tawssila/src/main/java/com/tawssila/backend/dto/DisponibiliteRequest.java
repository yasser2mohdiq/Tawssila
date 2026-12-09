package com.tawssila.backend.dto;

import jakarta.validation.constraints.NotNull;

public record DisponibiliteRequest(@NotNull Boolean disponible) {
}
