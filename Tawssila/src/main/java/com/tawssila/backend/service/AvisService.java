package com.tawssila.backend.service;

import com.tawssila.backend.dto.AvisRequest;
import com.tawssila.backend.dto.AvisResponse;
import com.tawssila.backend.entity.Avis;
import com.tawssila.backend.entity.Client;
import com.tawssila.backend.entity.Commande;
import com.tawssila.backend.enums.StatutCommande;
import com.tawssila.backend.exception.InvalidCommandeStateException;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.AvisRepository;
import com.tawssila.backend.repository.ClientRepository;
import com.tawssila.backend.repository.CommandeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AvisService {

    private final AvisRepository avisRepository;
    private final CommandeRepository commandeRepository;
    private final ClientRepository clientRepository;
    private final NotificationService notificationService;

    @Transactional
    public AvisResponse creer(String clientEmail, Long commandeId, AvisRequest request) {
        Client client = clientRepository.findByEmail(clientEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Client introuvable"));
        Commande commande = commandeRepository.findById(commandeId)
                .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable: " + commandeId));

        if (!commande.getClient().getId().equals(client.getId())) {
            throw new ResourceNotFoundException("Commande introuvable");
        }
        if (commande.getStatut() != StatutCommande.LIVREE) {
            throw new InvalidCommandeStateException("Avis possible uniquement sur une commande LIVREE");
        }
        if (avisRepository.findByCommandeId(commandeId).isPresent()) {
            throw new InvalidCommandeStateException("Un avis existe déjà pour cette commande");
        }

        Avis avis = new Avis();
        avis.setCommande(commande);
        avis.setClient(client);
        avis.setNote(request.note());
        avis.setCommentaire(request.commentaire());
        AvisResponse response = toResponse(avisRepository.save(avis));
        notificationService.notifierAdminsEtDispatchers(
                "NOUVEL_AVIS",
                client.getNom() + " a laissé un avis (" + request.note() + "/5) sur la commande #" + commande.getId()
        );
        return response;
    }

    @Transactional(readOnly = true)
    public Optional<AvisResponse> trouverPourClient(String clientEmail, Long commandeId) {
        Client client = clientRepository.findByEmail(clientEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Client introuvable"));
        Commande commande = commandeRepository.findById(commandeId)
                .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable: " + commandeId));
        if (!commande.getClient().getId().equals(client.getId())) {
            throw new ResourceNotFoundException("Commande introuvable");
        }
        if (commande.getStatut() != StatutCommande.LIVREE) {
            throw new InvalidCommandeStateException("Avis possible uniquement sur une commande LIVREE");
        }
        return avisRepository.findByCommandeId(commandeId)
                .filter(avis -> avis.getClient().getId().equals(client.getId()))
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<AvisResponse> lister() {
        return avisRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    private AvisResponse toResponse(Avis a) {
        return new AvisResponse(
                a.getId(),
                a.getCommande().getId(),
                a.getClient().getNom(),
                a.getNote(),
                a.getCommentaire(),
                a.getCreatedAt()
        );
    }
}
