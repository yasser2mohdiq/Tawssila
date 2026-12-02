package com.tawssila.backend.controller;

import com.tawssila.backend.dto.StatsResponse;
import com.tawssila.backend.service.StatsLivreurService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class StatsController {

    private final StatsLivreurService statsService;

    @GetMapping("/api/livreur/stats")
    public StatsResponse mesStats(Authentication authentication) {
        return statsService.mesStats(authentication.getName());
    }

    @GetMapping("/api/dispatcher/livreurs/{id}/stats")
    public StatsResponse statsLivreur(@PathVariable Long id) {
        return statsService.statsDe(id);
    }
}
