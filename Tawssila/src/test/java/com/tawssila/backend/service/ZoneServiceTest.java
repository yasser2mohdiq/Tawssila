package com.tawssila.backend.service;

import com.tawssila.backend.entity.Zone;
import com.tawssila.backend.enums.NiveauDistance;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.LivreurRepository;
import com.tawssila.backend.repository.ZoneRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ZoneServiceTest {

    @Test
    void publicCityListExcludesLegacyZonesWithoutDistanceLevels() {
        Zone city = new Zone();
        city.setNom("Casablanca");
        city.setRegion("Casablanca-Settat");
        city.setNiveauDistance(NiveauDistance.MEME_VILLE);
        city.setTarifBase(new BigDecimal("20.00"));

        Zone legacy = new Zone();
        legacy.setNom("Centre-ville");
        legacy.setTarifBase(new BigDecimal("25.00"));

        ZoneRepository repository = mock(ZoneRepository.class);
        when(repository.findAll()).thenReturn(List.of(legacy, city));
        ZoneService service = new ZoneService(
                repository,
                mock(CommandeRepository.class),
                mock(LivreurRepository.class));

        assertEquals(1, service.listerVilles().size());
        assertEquals("Casablanca", service.listerVilles().getFirst().nom());
        assertEquals(2, service.lister().size());
    }
}
