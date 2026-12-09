package com.tawssila.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(
        @NotBlank String motDePasseActuel,
        @NotBlank @Size(min = 8, max = 72) String nouveauMotDePasse
) {
}
