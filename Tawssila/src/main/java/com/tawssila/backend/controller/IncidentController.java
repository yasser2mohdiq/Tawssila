package com.tawssila.backend.controller;

import com.tawssila.backend.dto.IncidentRequest;
import com.tawssila.backend.dto.IncidentResponse;
import com.tawssila.backend.dto.ReprogrammerRequest;
import com.tawssila.backend.service.IncidentService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class IncidentController {

    private final IncidentService incidentService;

    @PostMapping("/api/client/commandes/{id}/incident")
    @ResponseStatus(HttpStatus.CREATED)
    public IncidentResponse declarerParClient(Authentication authentication,
                                              @PathVariable Long id,
                                              @Valid @RequestBody IncidentRequest request) {
        return incidentService.declarerParClient(authentication.getName(), id, request);
    }

    @PostMapping("/api/livreur/commandes/{id}/incident")
    @ResponseStatus(HttpStatus.CREATED)
    public IncidentResponse declarer(Authentication authentication,
                                     @PathVariable Long id,
                                     @Valid @RequestBody IncidentRequest request) {
        return incidentService.declarerParLivreur(authentication.getName(), id, request);
    }

    @GetMapping("/api/dispatcher/incidents")
    public List<IncidentResponse> lister() {
        return incidentService.lister();
    }

    @GetMapping("/api/dispatcher/incidents/non-reprogrammes")
    public List<IncidentResponse> listerNonReprogrammes() {
        return incidentService.listerNonReprogrammes();
    }

    @PostMapping("/api/dispatcher/incidents/{id}/reprogrammer")
    public IncidentResponse reprogrammer(@PathVariable Long id,
                                         @Valid @RequestBody ReprogrammerRequest request) {
        return incidentService.reprogrammer(id, request);
    }
}
