package com.tawssila.backend.service;

import com.tawssila.backend.entity.Zone;
import com.tawssila.backend.enums.NiveauDistance;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class TarificationServiceTest {

    private final TarificationService tarificationService = new TarificationService();

    @Test
    void appliesCityDistanceRateAndChargesEachStartedKiloOverFive() {
        Zone zone = new Zone();
        zone.setNiveauDistance(NiveauDistance.MEME_VILLE);

        assertEquals(0, tarificationService.calculer(
                zone, new BigDecimal("5.00"), null).compareTo(new BigDecimal("20.00")));
        assertEquals(0, tarificationService.calculer(
                zone, new BigDecimal("5.10"), null).compareTo(new BigDecimal("25.00")));
        assertEquals(0, tarificationService.calculer(
                zone, new BigDecimal("6.01"), null).compareTo(new BigDecimal("30.00")));
    }

    @Test
    void preservesDistancePricingForLegacyZones() {
        Zone zone = new Zone();
        zone.setTarifBase(new BigDecimal("25.00"));
        zone.setPrixParKm(new BigDecimal("3.00"));

        assertEquals(0, tarificationService.calculer(
                zone, BigDecimal.ONE, new BigDecimal("2.00")).compareTo(new BigDecimal("31.00")));
    }
}
