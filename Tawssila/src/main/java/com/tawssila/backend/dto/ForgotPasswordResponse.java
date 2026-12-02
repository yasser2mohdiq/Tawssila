package com.tawssila.backend.dto;

public record ForgotPasswordResponse(
        String message,
        String token
) {
}
