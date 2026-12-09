package com.tawssila.backend.dto;

import java.time.Instant;

public record CourierLocationResponse(
        double latitude,
        double longitude,
        Instant updatedAt
) {
}
