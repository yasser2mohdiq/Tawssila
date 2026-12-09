package com.tawssila.backend.dto;

import java.time.Instant;

public record DeliveryProofResponse(
        Long commandeId,
        Instant uploadedAt
) {
}
