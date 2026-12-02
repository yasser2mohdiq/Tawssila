package com.tawssila.backend.controller;

import com.tawssila.backend.dto.TrackingResponse;
import com.tawssila.backend.service.CommandeService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicTrackingController {

    private final CommandeService commandeService;

    @GetMapping("/track/{trackingNumber}")
    public TrackingResponse track(@PathVariable String trackingNumber) {
        return commandeService.suiviPublic(trackingNumber);
    }
}
