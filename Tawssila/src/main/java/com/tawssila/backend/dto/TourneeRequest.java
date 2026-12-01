package com.tawssila.backend.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

public record TourneeRequest(
        @NotNull Long livreurId,
        @NotEmpty List<@NotNull Long> commandeIds,
        LocalDate date
) {
}
