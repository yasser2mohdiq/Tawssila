package com.tawssila.backend.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record ReprogrammerRequest(
        @NotNull LocalDate reprogrammeLe
) {
}
