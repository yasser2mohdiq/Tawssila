package com.tawssila.backend.dto;

import java.time.Instant;

public record NotificationResponse(
        Long id,
        String type,
        String message,
        boolean lue,
        Instant createdAt
) {
}
