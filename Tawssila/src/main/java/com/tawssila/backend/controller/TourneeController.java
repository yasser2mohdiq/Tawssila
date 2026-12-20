package com.tawssila.backend.controller;

import com.tawssila.backend.dto.TourneeRequest;
import com.tawssila.backend.dto.TourneeResponse;
import com.tawssila.backend.service.TourneeService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class TourneeController {

    private final TourneeService tourneeService;

    @PostMapping("/api/dispatcher/tournees")
    @ResponseStatus(HttpStatus.CREATED)
    public TourneeResponse creer(@Valid @RequestBody TourneeRequest request) {
        return tourneeService.creer(request);
    }

    @GetMapping("/api/dispatcher/tournees")
    public List<TourneeResponse> lister() {
        return tourneeService.lister();
    }

    @GetMapping("/api/livreur/tournees/aujourdhui")
    public ResponseEntity<TourneeResponse> aujourdhui(Authentication authentication) {
        return tourneeService.tourneeAujourdhui(authentication.getName())
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/api/livreur/tournees/demarrer")
    public TourneeResponse demarrer(Authentication authentication) {
        return tourneeService.demarrer(authentication.getName());
    }

    @PostMapping("/api/livreur/tournees/terminer")
    public TourneeResponse terminer(Authentication authentication) {
        return tourneeService.terminer(authentication.getName());
    }
}
