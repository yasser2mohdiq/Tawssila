package com.tawssila.backend.service;

import com.tawssila.backend.dto.ZoneRequest;
import com.tawssila.backend.dto.ZoneResponse;
import com.tawssila.backend.entity.Zone;
import com.tawssila.backend.enums.NiveauDistance;
import com.tawssila.backend.exception.DuplicateResourceException;
import com.tawssila.backend.exception.InvalidCommandeStateException;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.LivreurRepository;
import com.tawssila.backend.repository.ZoneRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Comparator;

@Service
@RequiredArgsConstructor
public class ZoneService {

    private final ZoneRepository zoneRepository;
    private final CommandeRepository commandeRepository;
    private final LivreurRepository livreurRepository;

    @Transactional(readOnly = true)
    public List<ZoneResponse> lister() {
        return listerZones(false);
    }

    @Transactional(readOnly = true)
    public List<ZoneResponse> listerVilles() {
        return listerZones(true);
    }

    private List<ZoneResponse> listerZones(boolean seulementVilles) {
        return zoneRepository.findAll().stream()
                .filter(zone -> !seulementVilles || zone.getNiveauDistance() != null)
                .sorted(Comparator.comparing(
                                Zone::getRegion,
                                Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER))
                        .thenComparing(Zone::getNom, String.CASE_INSENSITIVE_ORDER))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ZoneResponse get(Long id) {
        return toResponse(findZone(id));
    }

    @Transactional
    public ZoneResponse creer(ZoneRequest request) {
        String nom = request.nom().trim();
        if (zoneRepository.existsByNomIgnoreCase(nom)) {
            throw new DuplicateResourceException("Zone déjà existante: " + nom);
        }
        Zone zone = new Zone();
        zone.setNom(nom);
        applyRequest(zone, request);
        return toResponse(zoneRepository.save(zone));
    }

    @Transactional
    public ZoneResponse modifier(Long id, ZoneRequest request) {
        Zone zone = findZone(id);
        String nom = request.nom().trim();
        zoneRepository.findByNomIgnoreCase(nom)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("Zone déjà existante: " + nom);
                });
        zone.setNom(nom);
        applyRequest(zone, request);
        return toResponse(zone);
    }

    @Transactional
    public void supprimer(Long id) {
        Zone zone = findZone(id);
        if (commandeRepository.existsByZoneId(id)) {
            throw new InvalidCommandeStateException("Impossible de supprimer: des commandes utilisent cette zone");
        }
        if (livreurRepository.existsByZoneId(id)) {
            throw new InvalidCommandeStateException("Impossible de supprimer: des livreurs sont liés à cette zone");
        }
        zoneRepository.delete(zone);
    }

    private Zone findZone(Long id) {
        return zoneRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Zone introuvable: " + id));
    }

    private void applyRequest(Zone zone, ZoneRequest request) {
        zone.setRegion(request.region() == null || request.region().isBlank()
                ? null
                : request.region().trim());
        NiveauDistance niveau = request.niveauDistance();
        zone.setNiveauDistance(niveau);
        if (niveau != null) {
            zone.setTarifBase(niveau.getTarifBase());
            zone.setPrixParKm(null);
        } else {
            zone.setTarifBase(request.tarifBase());
            zone.setPrixParKm(request.prixParKm());
        }
    }

    private ZoneResponse toResponse(Zone zone) {
        return new ZoneResponse(
                zone.getId(),
                zone.getNom(),
                zone.getRegion(),
                zone.getNiveauDistance(),
                zone.getTarifBase(),
                zone.getPrixParKm());
    }
}
