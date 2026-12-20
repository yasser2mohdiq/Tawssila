package com.tawssila.backend.security;

import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.entity.Role;
import com.tawssila.backend.enums.RoleNom;
import com.tawssila.backend.repository.UtilisateurRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CustomUserDetailsServiceTest {

    @Test
    void enablesPendingDriverLoginWithRestrictedAuthority() {
        UtilisateurRepository users = mock(UtilisateurRepository.class);
        Livreur livreur = new Livreur();
        livreur.setEmail("driver@example.com");
        livreur.setMotDePasse("encoded");
        livreur.setActif(false);
        livreur.setRole(new Role(1L, RoleNom.LIVREUR));
        when(users.findByEmail(livreur.getEmail())).thenReturn(Optional.of(livreur));
        CustomUserDetailsService service = new CustomUserDetailsService(users);

        UserDetails details = service.loadUserByUsername(livreur.getEmail());

        assertTrue(details.isEnabled());
        assertTrue(details.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_LIVREUR_PENDING".equals(authority.getAuthority())));
        assertTrue(details.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_LIVREUR".equals(authority.getAuthority())));
    }
}
