package com.tawssila.backend.controller;

import com.tawssila.backend.dto.CommandeResponse;
import com.tawssila.backend.service.CommandeService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class AdminPaymentController {

    private final CommandeService commandeService;

    @PutMapping("/api/admin/paiements/virements/{commandeId}/confirmer")
    public CommandeResponse confirmerVirement(@PathVariable Long commandeId) {
        return commandeService.confirmerVirement(commandeId);
    }
}
