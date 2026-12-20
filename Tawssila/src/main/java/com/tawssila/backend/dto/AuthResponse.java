package com.tawssila.backend.dto;

public record AuthResponse(
        String token,
        String refreshToken,
        String email,
        String nom,
        String role,
        boolean actif
) {
}
