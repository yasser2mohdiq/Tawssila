package com.tawssila.backend.config;

import com.tawssila.backend.repository.ClientRepository;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.LivreurRepository;
import com.tawssila.backend.repository.RoleRepository;
import com.tawssila.backend.repository.UtilisateurRepository;
import com.tawssila.backend.repository.VehiculeRepository;
import com.tawssila.backend.repository.ZoneRepository;
import com.tawssila.backend.entity.Zone;
import com.tawssila.backend.enums.NiveauDistance;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.lang.reflect.Field;
import org.mockito.ArgumentCaptor;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class DataInitializerTest {

    @Test
    void doesNotSeedDemoRecordsByDefault() throws Exception {
        RoleRepository roles = mock(RoleRepository.class);
        UtilisateurRepository users = mock(UtilisateurRepository.class);
        ZoneRepository zones = mock(ZoneRepository.class);
        VehiculeRepository vehicles = mock(VehiculeRepository.class);
        ClientRepository clients = mock(ClientRepository.class);
        LivreurRepository couriers = mock(LivreurRepository.class);
        CommandeRepository commands = mock(CommandeRepository.class);
        DataInitializer initializer = initializer(
                roles, users, zones, vehicles, clients, couriers, commands);
        setField(initializer, "adminEmail", "admin@example.com");
        when(users.existsByEmail("admin@example.com")).thenReturn(true);

        initializer.initData().run();

        verify(users).existsByEmail("admin@example.com");
        ArgumentCaptor<Zone> seededZones = ArgumentCaptor.forClass(Zone.class);
        verify(zones, atLeastOnce()).save(seededZones.capture());
        assertTrue(seededZones.getAllValues().stream().anyMatch(zone ->
                zone.getNom().equals("Rabat")
                        && zone.getRegion().equals("Rabat-Salé-Kénitra")
                        && zone.getNiveauDistance() == NiveauDistance.PROCHE));
        verifyNoInteractions(vehicles, clients, couriers, commands);
    }

    @Test
    void requiresAnAdminPasswordWhenBootstrappingTheFirstAdmin() throws Exception {
        UtilisateurRepository users = mock(UtilisateurRepository.class);
        DataInitializer initializer = initializer(
                mock(RoleRepository.class),
                users,
                mock(ZoneRepository.class),
                mock(VehiculeRepository.class),
                mock(ClientRepository.class),
                mock(LivreurRepository.class),
                mock(CommandeRepository.class));
        setField(initializer, "adminEmail", "admin@example.com");
        setField(initializer, "adminPassword", "");
        when(users.existsByEmail("admin@example.com")).thenReturn(false);

        IllegalStateException error = assertThrows(
                IllegalStateException.class,
                () -> initializer.initData().run());

        assertTrue(error.getMessage().contains("ADMIN_PASSWORD"));
    }

    private DataInitializer initializer(
            RoleRepository roles,
            UtilisateurRepository users,
            ZoneRepository zones,
            VehiculeRepository vehicles,
            ClientRepository clients,
            LivreurRepository couriers,
            CommandeRepository commands) {
        return new DataInitializer(
                roles, users, zones, vehicles, clients, couriers, commands, mock(PasswordEncoder.class));
    }

    private void setField(DataInitializer initializer, String fieldName, Object value) throws Exception {
        Field field = DataInitializer.class.getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(initializer, value);
    }
}
