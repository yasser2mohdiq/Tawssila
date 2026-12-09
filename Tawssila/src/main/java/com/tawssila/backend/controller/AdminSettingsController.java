package com.tawssila.backend.controller;

import com.tawssila.backend.dto.PlatformSettingsResponse;
import com.tawssila.backend.dto.UpdatePlatformSettingsRequest;
import com.tawssila.backend.service.PlatformSettingsService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/settings")
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class AdminSettingsController {

    private final PlatformSettingsService settingsService;

    @GetMapping
    public PlatformSettingsResponse get() {
        return settingsService.get();
    }

    @PutMapping
    public PlatformSettingsResponse update(@Valid @RequestBody UpdatePlatformSettingsRequest request) {
        return settingsService.update(request);
    }
}
