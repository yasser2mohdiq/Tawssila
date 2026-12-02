package com.tawssila.backend.controller;

import com.tawssila.backend.dto.AdresseRequest;
import com.tawssila.backend.dto.AdresseResponse;
import com.tawssila.backend.service.AdresseService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/client/adresses")
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class AdresseController {

    private final AdresseService adresseService;

    @GetMapping
    public List<AdresseResponse> mesAdresses(Authentication authentication) {
        return adresseService.mesAdresses(authentication.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AdresseResponse creer(Authentication authentication, @Valid @RequestBody AdresseRequest request) {
        return adresseService.creer(authentication.getName(), request);
    }

    @PutMapping("/{id}")
    public AdresseResponse modifier(Authentication authentication,
                                    @PathVariable Long id,
                                    @Valid @RequestBody AdresseRequest request) {
        return adresseService.modifier(authentication.getName(), id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(Authentication authentication, @PathVariable Long id) {
        adresseService.supprimer(authentication.getName(), id);
    }
}
