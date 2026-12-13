package com.tawssila.backend.service;

import com.tawssila.backend.dto.CourierLocationRequest;
import com.tawssila.backend.entity.CourierLocation;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.repository.ClientRepository;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.CourierLocationRepository;
import com.tawssila.backend.repository.LivreurRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class CourierLocationContinuousSharingTest {

    @Test
    void acceptsLocationUpdatesThroughoutExplicitSharing() {
        CourierLocationRepository locations = mock(CourierLocationRepository.class);
        LivreurRepository couriers = mock(LivreurRepository.class);
        CommandeRepository orders = mock(CommandeRepository.class);
        Livreur courier = new Livreur();
        courier.setId(8L);
        when(couriers.findByEmail("courier@example.com")).thenReturn(Optional.of(courier));
        when(locations.findByLivreurId(8L)).thenReturn(Optional.empty());
        when(locations.save(any(CourierLocation.class))).thenAnswer(invocation -> invocation.getArgument(0));
        CourierLocationService service = new CourierLocationService(
                locations, couriers, orders, mock(ClientRepository.class));

        var result = service.update(
                "courier@example.com", new CourierLocationRequest(33.5731, -7.5898));

        assertEquals(33.5731, result.latitude());
        assertEquals(-7.5898, result.longitude());
        verifyNoInteractions(orders);
    }

    @Test
    void removesLastSharedPositionWhenCourierStopsSharing() {
        CourierLocationRepository locations = mock(CourierLocationRepository.class);
        LivreurRepository couriers = mock(LivreurRepository.class);
        Livreur courier = new Livreur();
        courier.setId(8L);
        CourierLocation location = new CourierLocation();
        when(couriers.findByEmail("courier@example.com")).thenReturn(Optional.of(courier));
        when(locations.findByLivreurId(8L)).thenReturn(Optional.of(location));
        CourierLocationService service = new CourierLocationService(
                locations, couriers, mock(CommandeRepository.class), mock(ClientRepository.class));

        service.stopSharing("courier@example.com");

        verify(locations).delete(location);
    }
}
