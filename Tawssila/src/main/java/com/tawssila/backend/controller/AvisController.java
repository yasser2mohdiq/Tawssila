package com.tawssila.backend.controller;

import com.tawssila.backend.dto.AvisRequest;
import com.tawssila.backend.dto.AvisResponse;
import com.tawssila.backend.service.AvisService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class AvisController {

    private final AvisService avisService;

    @PostMapping("/api/client/commandes/{id}/avis")
    @ResponseStatus(HttpStatus.CREATED)
    public AvisResponse creer(Authentication authentication,
                              @PathVariable Long id,
                              @Valid @RequestBody AvisRequest request) {
        return avisService.creer(authentication.getName(), id, request);
    }

    @GetMapping("/api/client/commandes/{id}/avis")
    public ResponseEntity<AvisResponse> trouverPourClient(Authentication authentication,
                                                           @PathVariable Long id) {
        return avisService.trouverPourClient(authentication.getName(), id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/api/dispatcher/avis")
    public List<AvisResponse> lister() {
        return avisService.lister();
    }
}
