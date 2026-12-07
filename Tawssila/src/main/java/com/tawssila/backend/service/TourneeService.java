package com.tawssila.backend.service;

import com.tawssila.backend.dto.TourneeRequest;
import com.tawssila.backend.dto.TourneeResponse;
import com.tawssila.backend.entity.Commande;
import com.tawssila.backend.entity.HistoriqueStatut;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.entity.Tournee;
import com.tawssila.backend.enums.StatutCommande;
import com.tawssila.backend.enums.StatutTournee;
import com.tawssila.backend.exception.InvalidCommandeStateException;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.HistoriqueStatutRepository;
import com.tawssila.backend.repository.LivreurRepository;
import com.tawssila.backend.repository.TourneeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class TourneeService {

    private final TourneeRepository tourneeRepository;
    private final LivreurRepository livreurRepository;
    private final CommandeRepository commandeRepository;
    private final HistoriqueStatutRepository historiqueStatutRepository;
    private final NotificationService notificationService;

    @Transactional
    public TourneeResponse creer(TourneeRequest request) {
        Livreur livreur = livreurRepository.findById(request.livreurId())
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable: " + request.livreurId()));
        if (!livreur.isActif()) {
            throw new InvalidCommandeStateException("Le livreur est inactif");
        }

        LocalDate date = request.date() != null ? request.date() : LocalDate.now();
        tourneeRepository.findByLivreurIdAndDate(livreur.getId(), date)
                .ifPresent(t -> { throw new InvalidCommandeStateException("Une tournée existe déjà pour ce livreur à cette date"); });

        Set<Commande> commandes = new LinkedHashSet<>();
        for (Long commandeId : request.commandeIds()) {
            Commande commande = commandeRepository.findById(commandeId)
                    .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable: " + commandeId));

            if (commande.getStatut() == StatutCommande.CREEE) {
                livreur.setDisponible(false);
                commande.setLivreur(livreur);
                commande.setStatut(StatutCommande.ASSIGNEE);
                commande.setAssigneeLe(Instant.now());
                commandeRepository.save(commande);

                HistoriqueStatut h = new HistoriqueStatut();
                h.setCommande(commande);
                h.setStatut(StatutCommande.ASSIGNEE);
                h.setCommentaire("Assignée au livreur " + livreur.getNom() + " (tournée du " + date + ")");
                historiqueStatutRepository.save(h);

                notificationService.notifier(commande.getClient(), "COMMANDE_ASSIGNEE",
                        "Votre commande #" + commande.getId() + " a été assignée à " + livreur.getNom());
            } else if (commande.getStatut() != StatutCommande.ASSIGNEE) {
                throw new InvalidCommandeStateException(
                        "La commande " + commandeId + " doit être CREEE ou ASSIGNEE (actuel: " + commande.getStatut() + ")");
            } else if (commande.getLivreur() == null || !commande.getLivreur().getId().equals(livreur.getId())) {
                throw new InvalidCommandeStateException("La commande " + commandeId + " n'est pas assignée à ce livreur");
            }
            commandes.add(commande);
        }

        Tournee tournee = new Tournee();
        tournee.setLivreur(livreur);
        tournee.setDate(date);
        tournee.setCommandes(commandes);
        Tournee saved = tourneeRepository.save(tournee);

        notificationService.notifier(
                livreur,
                "NOUVELLE_TOURNEE",
                "Une tournée (" + commandes.size() + " colis) a été planifiée pour vous le " + date
        );
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<TourneeResponse> lister() {
        return tourneeRepository.findAllByOrderByDateDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public TourneeResponse tourneeAujourdhui(String livreurEmail) {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        Tournee tournee = tourneeRepository.findByLivreurIdAndDate(livreur.getId(), LocalDate.now())
                .orElseThrow(() -> new ResourceNotFoundException("Aucune tournée aujourd'hui"));
        return toResponse(tournee);
    }

    @Transactional
    public TourneeResponse demarrer(String livreurEmail) {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        Tournee tournee = tourneeRepository.findByLivreurIdAndDate(livreur.getId(), LocalDate.now())
                .orElseThrow(() -> new ResourceNotFoundException("Aucune tournée aujourd'hui"));
        if (tournee.getStatut() != StatutTournee.PLANIFIEE) {
            throw new InvalidCommandeStateException("La tournée n'est pas planifiée (actuel: " + tournee.getStatut() + ")");
        }
        tournee.setStatut(StatutTournee.EN_COURS);
        Tournee saved = tourneeRepository.save(tournee);
        notificationService.notifierAdminsEtDispatchers(
                "TOURNEE_DEMARREE",
                livreur.getNom() + " a démarré sa tournée #" + saved.getId()
        );
        return toResponse(saved);
    }

    @Transactional
    public TourneeResponse terminer(String livreurEmail) {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        Tournee tournee = tourneeRepository.findByLivreurIdAndDate(livreur.getId(), LocalDate.now())
                .orElseThrow(() -> new ResourceNotFoundException("Aucune tournée aujourd'hui"));
        if (tournee.getStatut() != StatutTournee.EN_COURS) {
            throw new InvalidCommandeStateException("La tournée doit être EN_COURS pour être terminée (actuel: " + tournee.getStatut() + ")");
        }
        tournee.setStatut(StatutTournee.TERMINEE);
        Tournee saved = tourneeRepository.save(tournee);
        notificationService.notifierAdminsEtDispatchers(
                "TOURNEE_TERMINEE",
                livreur.getNom() + " a terminé sa tournée #" + saved.getId()
        );
        return toResponse(saved);
    }

    private TourneeResponse toResponse(Tournee t) {
        return new TourneeResponse(
                t.getId(),
                t.getLivreur().getId(),
                t.getLivreur().getNom(),
                t.getDate(),
                t.getStatut(),
                t.getCommandes().stream().map(Commande::getId).toList()
        );
    }
}
