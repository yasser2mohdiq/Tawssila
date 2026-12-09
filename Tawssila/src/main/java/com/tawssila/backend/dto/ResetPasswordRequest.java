package com.tawssila.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        @NotBlank String token,
        @NotBlank @Size(min = 8, message = "Le mot de passe doit contenir au moins 8 caractères")
        @Size(max = 72, message = "Le mot de passe ne peut pas dépasser 72 caractères")
        String motDePasse
) {
}
