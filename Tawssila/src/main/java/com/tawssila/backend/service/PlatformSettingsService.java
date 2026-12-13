package com.tawssila.backend.service;

import com.tawssila.backend.dto.PlatformSettingsResponse;
import com.tawssila.backend.dto.UpdatePlatformSettingsRequest;
import com.tawssila.backend.entity.PlatformSettings;
import com.tawssila.backend.repository.PlatformSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PlatformSettingsService {

    private static final long SETTINGS_ID = 1L;

    private final PlatformSettingsRepository repository;

    @Transactional
    public PlatformSettingsResponse get() {
        return toResponse(getOrCreate());
    }

    @Transactional
    public PlatformSettingsResponse update(UpdatePlatformSettingsRequest request) {
        PlatformSettings settings = getOrCreate();
        settings.setPlatformName(request.platformName().trim());
        if (request.hubVille() != null && !request.hubVille().isBlank()) {
            settings.setHubVille(request.hubVille().trim());
        }
        settings.setSupportEmail(normalize(request.supportEmail()));
        settings.setSupportTelephone(normalize(request.supportTelephone()));
        settings.setInAppNotificationsEnabled(request.inAppNotificationsEnabled());
        settings.setLegalName(normalize(request.legalName()));
        settings.setLegalAddress(normalize(request.legalAddress()));
        settings.setIce(normalize(request.ice()));
        settings.setTaxIdentifier(normalize(request.taxIdentifier()));
        settings.setTradeRegister(normalize(request.tradeRegister()));
        settings.setVatIdentifier(normalize(request.vatIdentifier()));
        return toResponse(repository.save(settings));
    }

    private PlatformSettings getOrCreate() {
        return repository.findById(SETTINGS_ID).orElseGet(() -> {
            PlatformSettings settings = new PlatformSettings();
            settings.setId(SETTINGS_ID);
            settings.setPlatformName("Tawssila");
            settings.setHubVille("Casablanca");
            settings.setInAppNotificationsEnabled(true);
            return repository.save(settings);
        });
    }

    private PlatformSettingsResponse toResponse(PlatformSettings settings) {
        return new PlatformSettingsResponse(
                settings.getPlatformName(),
                settings.getHubVille() == null || settings.getHubVille().isBlank()
                        ? "Casablanca"
                        : settings.getHubVille(),
                settings.getSupportEmail(),
                settings.getSupportTelephone(),
                settings.isInAppNotificationsEnabled(),
                settings.getLegalName(),
                settings.getLegalAddress(),
                settings.getIce(),
                settings.getTaxIdentifier(),
                settings.getTradeRegister(),
                settings.getVatIdentifier());
    }

    private String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
