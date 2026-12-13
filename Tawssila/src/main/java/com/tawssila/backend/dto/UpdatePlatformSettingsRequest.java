package com.tawssila.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdatePlatformSettingsRequest(
        @NotBlank @Size(max = 120) String platformName,
        @Size(max = 100) String hubVille,
        @Size(max = 254)
        @Pattern(regexp = "^$|^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
        String supportEmail,
        @Size(max = 32) String supportTelephone,
        boolean inAppNotificationsEnabled,
        @Size(max = 160) String legalName,
        @Size(max = 300) String legalAddress,
        @Size(max = 32) String ice,
        @Size(max = 32) String taxIdentifier,
        @Size(max = 32) String tradeRegister,
        @Size(max = 32) String vatIdentifier
) {
}
