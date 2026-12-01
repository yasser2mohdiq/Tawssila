package com.tawssila.backend.service;

import com.tawssila.backend.dto.IncidentRequest;
import com.tawssila.backend.dto.IncidentResponse;
import com.tawssila.backend.dto.ReprogrammerRequest;
import com.tawssila.backend.entity.Commande;
import com.tawssila.backend.entity.Incident;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.exception.InvalidCommandeStateException;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.IncidentRepository;
import com.tawssila.backend.repository.LivreurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class IncidentService {

    private final IncidentRepository incidentRepository;
    private final CommandeRepository commandeRepository;
    private final LivreurRepository livreurRepository;

    @Transactional
    public IncidentResponse declarerParLivreur(String livreurEmail, Long commandeId, IncidentRequest request) {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        Commande commande = commandeRepository.findById(commandeId)
                .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable: " + commandeId));

        if (commande.getLivreur() == null || !commande.getLivreur().getId().equals(livreur.getId())) {
            throw new ResourceNotFoundException("Commande introuvable pour ce livreur");
        }
        if (commande.getStatut() != com.tawssila.backend.enums.StatutCommande.EN_COURS
                && commande.getStatut() != com.tawssila.backend.enums.StatutCommande.ASSIGNEE) {
            throw new InvalidCommandeStateException(
                    "Incident impossible au statut " + commande.getStatut());
        }

        Incident incident = new Incident();
        incident.setCommande(commande);
        incident.setLivreur(livreur);
        incident.setType(request.type());
        incident.setDescription(request.description());
        return toResponse(incidentRepository.save(incident));
    }

    @Transactional(readOnly = true)
    public List<IncidentResponse> lister() {
        return incidentRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<IncidentResponse> listerNonReprogrammes() {
        return incidentRepository.findByReprogrammeLeIsNullOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public IncidentResponse reprogrammer(Long incidentId, ReprogrammerRequest request) {
        Incident incident = incidentRepository.findById(incidentId)
                .orElseThrow(() -> new ResourceNotFoundException("Incident introuvable: " + incidentId));
        incident.setReprogrammeLe(request.reprogrammeLe());
        return toResponse(incidentRepository.save(incident));
    }

    private IncidentResponse toResponse(Incident i) {
        return new IncidentResponse(
                i.getId(),
                i.getCommande().getId(),
                i.getLivreur() != null ? i.getLivreur().getNom() : null,
                i.getType(),
                i.getDescription(),
                i.getReprogrammeLe(),
                i.getCreatedAt()
        );
    }
}
