package com.tawssila.backend.service;

import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.enums.StatutCommande;
import com.tawssila.backend.exception.InvalidCommandeStateException;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.LivreurRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class LivreurDisponibiliteServiceTest {

    @Test
    void savesCourierAvailabilityChange() {
        LivreurRepository livreurs = mock(LivreurRepository.class);
        CommandeRepository commandes = mock(CommandeRepository.class);
        Livreur livreur = courier();
        when(livreurs.findByEmail("courier@example.com")).thenReturn(Optional.of(livreur));

        var result = new LivreurDisponibiliteService(livreurs, commandes)
                .modifier("courier@example.com", false);

        assertFalse(result.disponible());
        assertFalse(livreur.isDisponible());
        verify(livreurs).save(livreur);
    }

    @Test
    void doesNotAllowAvailableStatusWhileAnOrderIsAssigned() {
        LivreurRepository livreurs = mock(LivreurRepository.class);
        CommandeRepository commandes = mock(CommandeRepository.class);
        Livreur livreur = courier();
        when(livreurs.findByEmail("courier@example.com")).thenReturn(Optional.of(livreur));
        when(commandes.existsByLivreurIdAndStatut(livreur.getId(), StatutCommande.ASSIGNEE))
                .thenReturn(true);

        assertThrows(InvalidCommandeStateException.class, () ->
                new LivreurDisponibiliteService(livreurs, commandes)
                        .modifier("courier@example.com", true));

        verify(livreurs, never()).save(livreur);
        assertTrue(livreur.isDisponible());
    }

    private Livreur courier() {
        Livreur livreur = new Livreur();
        livreur.setId(8L);
        livreur.setEmail("courier@example.com");
        livreur.setActif(true);
        livreur.setDisponible(true);
        return livreur;
    }
}
