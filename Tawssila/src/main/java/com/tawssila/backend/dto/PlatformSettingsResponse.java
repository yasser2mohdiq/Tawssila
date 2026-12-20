package com.tawssila.backend.dto;

public record PlatformSettingsResponse(
        String platformName,
        String hubVille,
        String supportEmail,
        String supportTelephone,
        boolean inAppNotificationsEnabled,
        String legalName,
        String legalAddress,
        String ice,
        String taxIdentifier,
        String tradeRegister,
        String vatIdentifier
) {
}
