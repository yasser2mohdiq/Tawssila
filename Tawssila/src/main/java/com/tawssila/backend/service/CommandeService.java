package com.tawssila.backend.service;

import com.tawssila.backend.dto.AssignCommandeRequest;
import com.tawssila.backend.dto.CommandeResponse;
import com.tawssila.backend.dto.CreateCommandeRequest;
import com.tawssila.backend.dto.HistoriqueStatutResponse;
import com.tawssila.backend.entity.Client;
import com.tawssila.backend.entity.Commande;
import com.tawssila.backend.entity.HistoriqueStatut;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.entity.Paiement;
import com.tawssila.backend.entity.Zone;
import com.tawssila.backend.enums.ModePaiement;
import com.tawssila.backend.enums.StatutCommande;
import com.tawssila.backend.enums.StatutPaiement;
import com.tawssila.backend.exception.InvalidCommandeStateException;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.ClientRepository;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.DeliveryProofRepository;
import com.tawssila.backend.repository.HistoriqueStatutRepository;
import com.tawssila.backend.repository.LivreurRepository;
import com.tawssila.backend.repository.PaiementRepository;
import com.tawssila.backend.repository.ZoneRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CommandeService {

    private final CommandeRepository commandeRepository;
    private final DeliveryProofRepository deliveryProofRepository;
    private final ClientRepository clientRepository;
    private final LivreurRepository livreurRepository;
    private final ZoneRepository zoneRepository;
    private final HistoriqueStatutRepository historiqueStatutRepository;
    private final PaiementRepository paiementRepository;
    private final NotificationService notificationService;
    private final FactureService factureService;
    private final StatsLivreurService statsLivreurService;

    @Transactional
    public CommandeResponse creer(String clientEmail, CreateCommandeRequest request) {
        if (request.modePaiement() == ModePaiement.CARTE) {
            throw new InvalidCommandeStateException(
                    "Le paiement par carte n’est pas disponible tant qu’aucun prestataire n’est configuré");
        }
        Client client = findClientByEmail(clientEmail);
        Zone zone = zoneRepository.findById(request.zoneId())
                .orElseThrow(() -> new ResourceNotFoundException("Zone introuvable: " + request.zoneId()));

        Commande commande = new Commande();
        commande.setClient(client);
        commande.setZone(zone);
        commande.setAdresseDepart(request.adresseDepart().trim());
        commande.setAdresseArrivee(request.adresseArrivee().trim());
        commande.setDescription(blankToNull(request.description()));
        commande.setDistanceKm(request.distanceKm());
        commande.setTarif(calculerTarif(zone, request.distanceKm()));
        commande.setStatut(StatutCommande.CREEE);

        Commande saved = commandeRepository.save(commande);
        recordHistorique(saved, StatutCommande.CREEE, "Commande créée");
        creerPaiement(saved, request.modePaiement());
        notificationService.notifierAdminsEtDispatchers(
                "NOUVELLE_COMMANDE",
                "Nouvelle commande #" + saved.getId() + " (" + saved.getTrackingNumber() + ") créée par "
                        + client.getNom() + " · Zone " + zone.getNom()
        );
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<CommandeResponse> mesCommandesClient(String clientEmail) {
        Client client = findClientByEmail(clientEmail);
        return commandeRepository.findByClientIdOrderByCreeLeDesc(client.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public CommandeResponse getPourClient(String clientEmail, Long commandeId) {
        Commande commande = findCommande(commandeId);
        ensureClientOwner(commande, clientEmail);
        return toResponse(commande);
    }

    @Transactional
    public CommandeResponse annulerParClient(String clientEmail, Long commandeId) {
        Commande commande = findCommande(commandeId);
        ensureClientOwner(commande, clientEmail);

        if (commande.getStatut() != StatutCommande.CREEE && commande.getStatut() != StatutCommande.ASSIGNEE) {
            throw new InvalidCommandeStateException(
                    "Impossible d'annuler une commande au statut " + commande.getStatut());
        }

        if (commande.getLivreur() != null) {
            commande.getLivreur().setDisponible(true);
        }

        commande.setStatut(StatutCommande.ANNULEE);
        commande.setAnnuleeLe(Instant.now());
        recordHistorique(commande, StatutCommande.ANNULEE, "Annulée par le client");
        majPaiementAnnulation(commande);
        if (commande.getLivreur() != null) {
            notificationService.notifier(commande.getLivreur(), "COMMANDE_ANNULEE",
                    "La commande #" + commande.getId() + " a été annulée par le client");
        }
        notificationService.notifierAdminsEtDispatchers(
                "COMMANDE_ANNULEE",
                "Commande #" + commande.getId() + " annulée par le client " + commande.getClient().getNom()
        );
        return toResponse(commande);
    }

    @Transactional(readOnly = true)
    public List<CommandeResponse> listerToutes() {
        return commandeRepository.findAllByOrderByCreeLeDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CommandeResponse> listerParStatut(StatutCommande statut) {
        return commandeRepository.findByStatutOrderByCreeLeAsc(statut).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public CommandeResponse assigner(Long commandeId, AssignCommandeRequest request) {
        Commande commande = findCommande(commandeId);
        if (commande.getStatut() != StatutCommande.CREEE) {
            throw new InvalidCommandeStateException(
                    "Seule une commande CREEE peut être assignée (actuel: " + commande.getStatut() + ")");
        }

        Livreur livreur = livreurRepository.findById(request.livreurId())
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable: " + request.livreurId()));

        if (!livreur.isActif()) {
            throw new InvalidCommandeStateException("Le livreur est inactif");
        }
        if (!livreur.isDisponible()) {
            throw new InvalidCommandeStateException("Le livreur n'est pas disponible");
        }

        livreur.setDisponible(false);
        commande.setLivreur(livreur);
        commande.setStatut(StatutCommande.ASSIGNEE);
        commande.setAssigneeLe(Instant.now());
        recordHistorique(commande, StatutCommande.ASSIGNEE, "Assignée au livreur " + livreur.getNom());
        notificationService.notifier(commande.getClient(), "COMMANDE_ASSIGNEE",
                "Votre commande #" + commande.getId() + " a été assignée à " + livreur.getNom());
        notificationService.notifier(livreur, "COMMANDE_ASSIGNEE",
                "Nouvelle livraison assignée: commande #" + commande.getId());
        return toResponse(commande);
    }

    @Transactional(readOnly = true)
    public List<CommandeResponse> commandesDisponibles() {
        return commandeRepository.findByStatutOrderByCreeLeAsc(StatutCommande.CREEE).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public CommandeResponse accepter(String livreurEmail, Long commandeId) {
        Commande commande = findCommande(commandeId);
        if (commande.getStatut() != StatutCommande.CREEE) {
            throw new InvalidCommandeStateException(
                    "Cette commande n'est plus disponible (statut: " + commande.getStatut() + ")");
        }

        Livreur livreur = findLivreurByEmail(livreurEmail);
        if (!livreur.isActif()) {
            throw new InvalidCommandeStateException("Votre compte livreur est inactif");
        }
        if (!livreur.isDisponible()) {
            throw new InvalidCommandeStateException("Vous n'êtes pas disponible pour une nouvelle course");
        }

        livreur.setDisponible(false);
        commande.setLivreur(livreur);
        commande.setStatut(StatutCommande.ASSIGNEE);
        commande.setAssigneeLe(Instant.now());
        recordHistorique(commande, StatutCommande.ASSIGNEE, "Acceptée par le livreur " + livreur.getNom());
        notificationService.notifier(commande.getClient(), "COMMANDE_ASSIGNEE",
                "Votre commande #" + commande.getId() + " a été acceptée par " + livreur.getNom());
        notificationService.notifierAdminsEtDispatchers(
                "COMMANDE_ASSIGNEE",
                "Commande #" + commande.getId() + " acceptée par le livreur " + livreur.getNom()
        );
        return toResponse(commande);
    }

    @Transactional(readOnly = true)
    public List<CommandeResponse> mesCommandesLivreur(String livreurEmail) {
        Livreur livreur = findLivreurByEmail(livreurEmail);
        return commandeRepository.findByLivreurIdOrderByCreeLeDesc(livreur.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public CommandeResponse demarrer(String livreurEmail, Long commandeId) {
        Commande commande = findCommandePourLivreur(livreurEmail, commandeId);
        if (commande.getStatut() != StatutCommande.ASSIGNEE) {
            throw new InvalidCommandeStateException(
                    "La livraison ne peut démarrer que depuis ASSIGNEE (actuel: " + commande.getStatut() + ")");
        }
        commande.setStatut(StatutCommande.EN_COURS);
        commande.setDemarreeLe(Instant.now());
        recordHistorique(commande, StatutCommande.EN_COURS, "Livraison démarrée");
        notificationService.notifier(commande.getClient(), "COMMANDE_EN_COURS",
                "La livraison de votre commande #" + commande.getId() + " a démarré");
        notificationService.notifierAdminsEtDispatchers(
                "LIVRAISON_DEMARREE",
                commande.getLivreur().getNom() + " a démarré la livraison de la commande #" + commande.getId()
        );
        return toResponse(commande);
    }

    @Transactional
    public CommandeResponse livrer(String livreurEmail, Long commandeId) {
        Commande commande = findCommandePourLivreur(livreurEmail, commandeId);
        if (commande.getStatut() != StatutCommande.EN_COURS) {
            throw new InvalidCommandeStateException(
                    "La commande ne peut être livrée que depuis EN_COURS (actuel: " + commande.getStatut() + ")");
        }
        if (!deliveryProofRepository.existsByCommandeId(commandeId)) {
            throw new InvalidCommandeStateException(
                    "Ajoutez la signature et la photo de remise avant de confirmer la livraison");
        }
        commande.setStatut(StatutCommande.LIVREE);
        commande.setLivreeLe(Instant.now());
        commande.getLivreur().setDisponible(true);
        recordHistorique(commande, StatutCommande.LIVREE, "Colis livré");
        if (paiementRepository.findByCommandeId(commande.getId())
                .map(paiement -> paiement.getMode() == ModePaiement.COD)
                .orElse(false)) {
            marquerPaiementPaye(commande);
        }
        statsLivreurService.incrementerLivraison(commande.getLivreur());
        factureService.creerSiAbsente(commande);
        notificationService.notifier(commande.getClient(), "COMMANDE_LIVREE",
                "Votre commande #" + commande.getId() + " a été livrée");
        notificationService.notifierAdminsEtDispatchers(
                "COMMANDE_LIVREE",
                "Commande #" + commande.getId() + " livrée par " + commande.getLivreur().getNom()
        );
        return toResponse(commande);
    }

    @Transactional(readOnly = true)
    public List<HistoriqueStatutResponse> historique(Long commandeId) {
        findCommande(commandeId);
        return historiqueStatutRepository.findByCommandeIdOrderByCreatedAtAsc(commandeId).stream()
                .map(h -> new HistoriqueStatutResponse(h.getId(), h.getStatut(), h.getCommentaire(), h.getCreatedAt()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<HistoriqueStatutResponse> historiquePourClient(String clientEmail, Long commandeId) {
        Commande commande = findCommande(commandeId);
        ensureClientOwner(commande, clientEmail);
        return historiqueStatutRepository.findByCommandeIdOrderByCreatedAtAsc(commandeId).stream()
                .map(h -> new HistoriqueStatutResponse(h.getId(), h.getStatut(), h.getCommentaire(), h.getCreatedAt()))
                .toList();
    }

    @Transactional(readOnly = true)
    public com.tawssila.backend.dto.TrackingResponse suiviPublic(String trackingNumber) {
        Commande commande = commandeRepository.findByTrackingNumber(trackingNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable"));
        List<HistoriqueStatutResponse> historique = historiqueStatutRepository
                .findByCommandeIdOrderByCreatedAtAsc(commande.getId()).stream()
                .map(h -> new HistoriqueStatutResponse(h.getId(), h.getStatut(), h.getCommentaire(), h.getCreatedAt()))
                .toList();
        return new com.tawssila.backend.dto.TrackingResponse(
                commande.getTrackingNumber(),
                commande.getStatut(),
                commande.getZone().getNom(),
                commande.getCreeLe(),
                commande.getAssigneeLe(),
                commande.getDemarreeLe(),
                commande.getLivreeLe(),
                commande.getAnnuleeLe(),
                historique
        );
    }

    private void notifierLivreursDisponibles(Commande commande) {
        livreurRepository.findByDisponibleTrueAndActifTrue().stream()
                .filter(l -> l.getZone() == null || commande.getZone() == null
                        || l.getZone().getId().equals(commande.getZone().getId()))
                .forEach(l -> notificationService.notifier(l, "COMMANDE_DISPONIBLE",
                        "Nouvelle course disponible: commande #" + commande.getId()
                                + " (" + commande.getTrackingNumber() + ") · Zone "
                                + commande.getZone().getNom() + " · " + commande.getTarif() + " DA"));
    }

    private void recordHistorique(Commande commande, StatutCommande statut, String commentaire) {
        HistoriqueStatut h = new HistoriqueStatut();
        h.setCommande(commande);
        h.setStatut(statut);
        h.setCommentaire(commentaire);
        historiqueStatutRepository.save(h);
    }

    private void creerPaiement(Commande commande, ModePaiement mode) {
        Paiement paiement = new Paiement();
        paiement.setCommande(commande);
        paiement.setMode(mode != null ? mode : ModePaiement.COD);
        paiement.setStatut(StatutPaiement.IMPAYE);
        paiement.setMontant(commande.getTarif());
        paiementRepository.save(paiement);
    }

    private void marquerPaiementPaye(Commande commande) {
        paiementRepository.findByCommandeId(commande.getId()).ifPresent(p -> {
            p.setStatut(StatutPaiement.PAYE);
            p.setPayeLe(Instant.now());
            paiementRepository.save(p);
        });
    }

    private void majPaiementAnnulation(Commande commande) {
        paiementRepository.findByCommandeId(commande.getId()).ifPresent(p -> {
            p.setStatut(p.getStatut() == StatutPaiement.PAYE ? StatutPaiement.REMBOURSE : StatutPaiement.ANNULE);
            paiementRepository.save(p);
        });
    }

    @Transactional
    public CommandeResponse confirmerVirement(Long commandeId) {
        Commande commande = findCommande(commandeId);
        if (commande.getStatut() != StatutCommande.LIVREE) {
            throw new InvalidCommandeStateException("Le virement ne peut être confirmé qu’après la livraison");
        }
        Paiement paiement = paiementRepository.findByCommandeId(commandeId)
                .orElseThrow(() -> new ResourceNotFoundException("Paiement introuvable"));
        if (paiement.getMode() != ModePaiement.VIREMENT) {
            throw new InvalidCommandeStateException("Cette commande n’est pas payée par virement");
        }
        if (paiement.getStatut() != StatutPaiement.PAYE) {
            paiement.setStatut(StatutPaiement.PAYE);
            paiement.setPayeLe(Instant.now());
            paiementRepository.save(paiement);
            notificationService.notifier(commande.getClient(), "PAIEMENT_CONFIRME",
                    "Le virement de la commande #" + commandeId + " a été confirmé.");
        }
        return toResponse(commande);
    }

    private Commande findCommandePourLivreur(String livreurEmail, Long commandeId) {
        Commande commande = findCommande(commandeId);
        Livreur livreur = findLivreurByEmail(livreurEmail);
        if (commande.getLivreur() == null || !commande.getLivreur().getId().equals(livreur.getId())) {
            throw new ResourceNotFoundException("Commande introuvable pour ce livreur");
        }
        return commande;
    }

    private void ensureClientOwner(Commande commande, String clientEmail) {
        if (!commande.getClient().getEmail().equalsIgnoreCase(clientEmail)) {
            throw new ResourceNotFoundException("Commande introuvable");
        }
    }

    private Commande findCommande(Long id) {
        return commandeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable: " + id));
    }

    private Client findClientByEmail(String email) {
        return clientRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Client introuvable"));
    }

    private Livreur findLivreurByEmail(String email) {
        return livreurRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
    }

    private java.math.BigDecimal calculerTarif(Zone zone, java.math.BigDecimal distanceKm) {
        if (distanceKm != null && zone.getPrixParKm() != null) {
            return zone.getTarifBase().add(zone.getPrixParKm().multiply(distanceKm));
        }
        return zone.getTarifBase();
    }

    private static String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private CommandeResponse toResponse(Commande commande) {
        return new CommandeResponse(
                commande.getId(),
                commande.getClient().getId(),
                commande.getClient().getNom(),
                commande.getLivreur() != null ? commande.getLivreur().getId() : null,
                commande.getLivreur() != null ? commande.getLivreur().getNom() : null,
                commande.getZone().getId(),
                commande.getZone().getNom(),
                commande.getAdresseDepart(),
                commande.getAdresseArrivee(),
                commande.getDescription(),
                commande.getTrackingNumber(),
                commande.getStatut(),
                commande.getTarif(),
                commande.getDistanceKm(),
                commande.getCreeLe(),
                commande.getAssigneeLe(),
                commande.getDemarreeLe(),
                commande.getLivreeLe(),
                commande.getAnnuleeLe(),
                paiementRepository.findByCommandeId(commande.getId())
                        .map(Paiement::getMode).orElse(null),
                paiementRepository.findByCommandeId(commande.getId())
                        .map(Paiement::getStatut).orElse(null)
        );
    }
}
