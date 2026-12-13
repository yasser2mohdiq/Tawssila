package com.tawssila.backend.service;

import com.tawssila.backend.entity.Zone;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class TarificationService {

    private static final BigDecimal POIDS_INCLUS_KG = new BigDecimal("5");
    private static final BigDecimal SUPPLEMENT_PAR_KG = new BigDecimal("5");

    public BigDecimal calculer(Zone zone, BigDecimal poids, BigDecimal distanceKm) {
        BigDecimal tarifBase = zone.getNiveauDistance() == null
                ? tarifHistorique(zone, distanceKm)
                : zone.getNiveauDistance().getTarifBase();
        BigDecimal poidsFacture = poids == null ? BigDecimal.ONE : poids;
        BigDecimal kilosSupplementaires = poidsFacture.subtract(POIDS_INCLUS_KG)
                .max(BigDecimal.ZERO)
                .setScale(0, RoundingMode.CEILING);
        return tarifBase.add(kilosSupplementaires.multiply(SUPPLEMENT_PAR_KG));
    }

    private BigDecimal tarifHistorique(Zone zone, BigDecimal distanceKm) {
        if (distanceKm != null && zone.getPrixParKm() != null) {
            return zone.getTarifBase().add(zone.getPrixParKm().multiply(distanceKm));
        }
        return zone.getTarifBase();
    }
}
