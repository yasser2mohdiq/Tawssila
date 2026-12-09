package com.tawssila.backend.controller;

import com.tawssila.backend.dto.CourierLocationRequest;
import com.tawssila.backend.dto.CourierLocationResponse;
import com.tawssila.backend.service.CourierLocationService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class CourierLocationController {

    private final CourierLocationService locationService;

    @PutMapping("/api/livreur/localisation")
    public CourierLocationResponse update(Authentication authentication,
                                          @Valid @RequestBody CourierLocationRequest request) {
        return locationService.update(authentication.getName(), request);
    }

    @GetMapping("/api/client/commandes/{id}/position")
    public ResponseEntity<CourierLocationResponse> getForClient(Authentication authentication,
                                                                 @PathVariable Long id) {
        return locationService.getForClient(authentication.getName(), id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }
}
