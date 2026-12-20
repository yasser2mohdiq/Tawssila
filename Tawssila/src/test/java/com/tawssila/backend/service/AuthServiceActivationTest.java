package com.tawssila.backend.service;

import com.tawssila.backend.entity.DocumentLivreur;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.entity.Role;
import com.tawssila.backend.enums.RoleNom;
import com.tawssila.backend.exception.InvalidRoleException;
import com.tawssila.backend.repository.DocumentLivreurRepository;
import com.tawssila.backend.repository.EmailVerificationTokenRepository;
import com.tawssila.backend.repository.PasswordResetTokenRepository;
import com.tawssila.backend.repository.RefreshTokenRepository;
import com.tawssila.backend.repository.RoleRepository;
import com.tawssila.backend.repository.UtilisateurRepository;
import com.tawssila.backend.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuthServiceActivationTest {

    @Test
    void refusesActivationUntilAllRequiredDocumentsAreSubmitted() {
        UtilisateurRepository users = mock(UtilisateurRepository.class);
        DocumentLivreurRepository documents = mock(DocumentLivreurRepository.class);
        Livreur livreur = pendingLivreur();
        when(users.findById(7L)).thenReturn(Optional.of(livreur));
        when(documents.findByLivreurIdOrderByUploadedAtDesc(7L)).thenReturn(List.of(document("CIN")));
        AuthService service = service(users, documents);

        InvalidRoleException error = assertThrows(
                InvalidRoleException.class,
                () -> service.setUserActive(7L, true, "admin@example.com"));

        assertTrue(error.getMessage().contains("PERMIS_CONDUIRE"));
        assertTrue(error.getMessage().contains("CARTE_GRISE"));
        assertTrue(error.getMessage().contains("ASSURANCE"));
        assertFalse(livreur.isActif());
    }

    @Test
    void activatesDriverOnlyAfterEveryRequiredDocumentIsSubmitted() {
        UtilisateurRepository users = mock(UtilisateurRepository.class);
        DocumentLivreurRepository documents = mock(DocumentLivreurRepository.class);
        Livreur livreur = pendingLivreur();
        when(users.findById(7L)).thenReturn(Optional.of(livreur));
        when(documents.findByLivreurIdOrderByUploadedAtDesc(7L)).thenReturn(List.of(
                document("CIN"),
                document("PERMIS_CONDUIRE"),
                document("CARTE_GRISE"),
                document("ASSURANCE")));
        AuthService service = service(users, documents);

        var response = service.setUserActive(7L, true, "admin@example.com");

        assertTrue(response.actif());
        assertTrue(livreur.isActif());
        assertTrue(livreur.isDisponible());
        verify(users).save(livreur);
    }

    private AuthService service(UtilisateurRepository users, DocumentLivreurRepository documents) {
        return new AuthService(
                users,
                mock(RoleRepository.class),
                mock(PasswordEncoder.class),
                mock(JwtService.class),
                mock(AuthenticationManager.class),
                mock(PasswordResetTokenRepository.class),
                mock(RefreshTokenRepository.class),
                mock(EmailVerificationTokenRepository.class),
                mock(NotificationService.class),
                mock(ApplicationEventPublisher.class),
                documents);
    }

    private Livreur pendingLivreur() {
        Livreur livreur = new Livreur();
        livreur.setId(7L);
        livreur.setEmail("driver@example.com");
        livreur.setNom("Driver");
        livreur.setActif(false);
        livreur.setDisponible(false);
        livreur.setRole(new Role(1L, RoleNom.LIVREUR));
        return livreur;
    }

    private DocumentLivreur document(String type) {
        DocumentLivreur document = new DocumentLivreur();
        document.setType(type);
        return document;
    }
}
