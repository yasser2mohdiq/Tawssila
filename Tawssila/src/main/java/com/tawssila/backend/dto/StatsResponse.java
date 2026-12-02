package com.tawssila.backend.dto;

public record StatsResponse(
        int totalLivraisons,
        int totalEchecs,
        double tauxReussite
) {
}
