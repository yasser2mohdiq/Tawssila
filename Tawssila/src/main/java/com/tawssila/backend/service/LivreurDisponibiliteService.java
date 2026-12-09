package com.tawssila.backend.service;

import com.tawssila.backend.dto.DisponibiliteResponse;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.enums.StatutCommande;
import com.tawssila.backend.exception.InvalidCommandeStateException;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.LivreurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LivreurDisponibiliteService {

    private final LivreurRepository livreurRepository;
    private final CommandeRepository commandeRepository;

    @Transactional(readOnly = true)
    public DisponibiliteResponse lire(String livreurEmail) {
        return new DisponibiliteResponse(trouverLivreur(livreurEmail).isDisponible());
    }

    @Transactional
    public DisponibiliteResponse modifier(String livreurEmail, boolean disponible) {
        Livreur livreur = trouverLivreur(livreurEmail);
        if (disponible && !livreur.isActif()) {
            throw new InvalidCommandeStateException("Un compte livreur inactif ne peut pas être disponible");
        }
        if (disponible && (commandeRepository.existsByLivreurIdAndStatut(
                livreur.getId(), StatutCommande.ASSIGNEE)
                || commandeRepository.existsByLivreurIdAndStatut(livreur.getId(), StatutCommande.EN_COURS))) {
            throw new InvalidCommandeStateException(
                    "Terminez ou annulez vos livraisons en cours avant de vous rendre disponible");
        }

        livreur.setDisponible(disponible);
        livreurRepository.save(livreur);
        return new DisponibiliteResponse(livreur.isDisponible());
    }

    private Livreur trouverLivreur(String email) {
        return livreurRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
    }
}
