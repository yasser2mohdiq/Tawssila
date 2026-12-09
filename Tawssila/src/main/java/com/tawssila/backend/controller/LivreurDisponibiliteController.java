package com.tawssila.backend.controller;

import com.tawssila.backend.dto.DisponibiliteRequest;
import com.tawssila.backend.dto.DisponibiliteResponse;
import com.tawssila.backend.service.LivreurDisponibiliteService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class LivreurDisponibiliteController {

    private final LivreurDisponibiliteService disponibiliteService;

    @GetMapping("/api/livreur/disponibilite")
    public DisponibiliteResponse lire(Authentication authentication) {
        return disponibiliteService.lire(authentication.getName());
    }

    @PutMapping("/api/livreur/disponibilite")
    public DisponibiliteResponse modifier(Authentication authentication,
                                          @Valid @RequestBody DisponibiliteRequest request) {
        return disponibiliteService.modifier(authentication.getName(), request.disponible());
    }
}
