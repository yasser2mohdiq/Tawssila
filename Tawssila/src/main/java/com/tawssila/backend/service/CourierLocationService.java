package com.tawssila.backend.service;

import com.tawssila.backend.dto.CourierLocationRequest;
import com.tawssila.backend.dto.CourierLocationResponse;
import com.tawssila.backend.entity.Commande;
import com.tawssila.backend.entity.CourierLocation;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.enums.StatutCommande;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.ClientRepository;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.CourierLocationRepository;
import com.tawssila.backend.repository.LivreurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class CourierLocationService {

    private final CourierLocationRepository locationRepository;
    private final LivreurRepository livreurRepository;
    private final CommandeRepository commandeRepository;
    private final ClientRepository clientRepository;

    @Transactional
    public CourierLocationResponse update(String livreurEmail, CourierLocationRequest request) {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        CourierLocation location = locationRepository.findByLivreurId(livreur.getId())
                .orElseGet(CourierLocation::new);
        location.setLivreur(livreur);
        location.setLatitude(BigDecimal.valueOf(request.latitude()));
        location.setLongitude(BigDecimal.valueOf(request.longitude()));
        location.setUpdatedAt(Instant.now());
        return toResponse(locationRepository.save(location));
    }

    @Transactional
    public void stopSharing(String livreurEmail) {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        locationRepository.findByLivreurId(livreur.getId()).ifPresent(locationRepository::delete);
    }

    @Transactional(readOnly = true)
    public Optional<CourierLocationResponse> getForClient(String clientEmail, Long commandeId) {
        Commande commande = commandeRepository.findById(commandeId)
                .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable"));
        var client = clientRepository.findByEmail(clientEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Client introuvable"));
        if (!commande.getClient().getId().equals(client.getId())) {
            throw new ResourceNotFoundException("Commande introuvable");
        }
        if (commande.getStatut() != StatutCommande.EN_COURS || commande.getLivreur() == null) {
            return Optional.empty();
        }
        return locationRepository.findByLivreurId(commande.getLivreur().getId())
                .filter(location -> location.getUpdatedAt().isAfter(Instant.now().minus(2, ChronoUnit.MINUTES)))
                .map(this::toResponse);
    }

    private CourierLocationResponse toResponse(CourierLocation location) {
        return new CourierLocationResponse(
                location.getLatitude().doubleValue(),
                location.getLongitude().doubleValue(),
                location.getUpdatedAt());
    }
}
