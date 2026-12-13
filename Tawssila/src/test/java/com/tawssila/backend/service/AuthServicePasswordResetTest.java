package com.tawssila.backend.service;

import com.tawssila.backend.dto.ForgotPasswordRequest;
import com.tawssila.backend.dto.ResetPasswordRequest;
import com.tawssila.backend.entity.PasswordResetToken;
import com.tawssila.backend.entity.RefreshToken;
import com.tawssila.backend.entity.Utilisateur;
import com.tawssila.backend.repository.EmailVerificationTokenRepository;
import com.tawssila.backend.repository.DocumentLivreurRepository;
import com.tawssila.backend.repository.PasswordResetTokenRepository;
import com.tawssila.backend.repository.RefreshTokenRepository;
import com.tawssila.backend.repository.RoleRepository;
import com.tawssila.backend.repository.UtilisateurRepository;
import com.tawssila.backend.security.JwtService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.lang.reflect.Field;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
class AuthServicePasswordResetTest {

    @Test
    void forgotPasswordPublishesEmailLinkWithoutReturningTheResetToken() throws Exception {
        UtilisateurRepository users = mock(UtilisateurRepository.class);
        PasswordResetTokenRepository resetTokens = mock(PasswordResetTokenRepository.class);
        ApplicationEventPublisher events = mock(ApplicationEventPublisher.class);
        Utilisateur user = new Utilisateur();
        user.setId(12L);
        user.setEmail("client@example.com");
        when(users.findByEmail(user.getEmail())).thenReturn(Optional.of(user));
        when(resetTokens.findByUtilisateurIdAndUsedFalse(user.getId())).thenReturn(List.of());
        AuthService service = service(users, resetTokens, mock(RefreshTokenRepository.class), events);
        setField(service, "frontendUrl", "https://tawssila.example/");

        var response = service.forgotPassword(new ForgotPasswordRequest(user.getEmail()));

        assertNull(response.token());
        assertTrue(response.message().contains("Si le compte existe"));
        ArgumentCaptor<PasswordResetToken> tokenCaptor = ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(resetTokens).save(tokenCaptor.capture());
        PasswordResetToken token = tokenCaptor.getValue();
        assertEquals(user, token.getUtilisateur());
        assertTrue(token.getExpiresAt().isAfter(Instant.now()));
        ArgumentCaptor<NotificationDeliveryEvent> eventCaptor =
                ArgumentCaptor.forClass(NotificationDeliveryEvent.class);
        verify(events).publishEvent(eventCaptor.capture());
        NotificationDeliveryEvent event = eventCaptor.getValue();
        assertEquals(user.getEmail(), event.email());
        assertNull(event.telephone());
        assertTrue(event.message().contains(
                "https://tawssila.example/reset-password?token=" + token.getToken()));
    }

    @Test
    void resetPasswordRevokesSessionsAndAllOutstandingResetTokens() {
        UtilisateurRepository users = mock(UtilisateurRepository.class);
        PasswordResetTokenRepository resetTokens = mock(PasswordResetTokenRepository.class);
        RefreshTokenRepository refreshTokens = mock(RefreshTokenRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        Utilisateur user = new Utilisateur();
        user.setId(12L);
        PasswordResetToken token = new PasswordResetToken();
        token.setUtilisateur(user);
        token.setToken("reset-token");
        token.setExpiresAt(Instant.now().plusSeconds(60));
        RefreshToken refreshToken = new RefreshToken();
        refreshToken.setRevoked(false);
        when(resetTokens.findByToken("reset-token")).thenReturn(Optional.of(token));
        when(resetTokens.findByUtilisateurIdAndUsedFalse(user.getId())).thenReturn(List.of());
        when(refreshTokens.findByUtilisateurId(user.getId())).thenReturn(List.of(refreshToken));
        when(encoder.encode("NewPassword123")).thenReturn("encoded-password");
        AuthService service = service(users, resetTokens, refreshTokens, mock(ApplicationEventPublisher.class), encoder);

        service.resetPassword(new ResetPasswordRequest("reset-token", "NewPassword123"));

        assertEquals("encoded-password", user.getMotDePasse());
        assertTrue(token.isUsed());
        assertTrue(refreshToken.isRevoked());
        verify(users).save(user);
        verify(refreshTokens).saveAll(List.of(refreshToken));
    }

    private AuthService service(
            UtilisateurRepository users,
            PasswordResetTokenRepository resetTokens,
            RefreshTokenRepository refreshTokens,
            ApplicationEventPublisher events) {
        return service(users, resetTokens, refreshTokens, events, mock(PasswordEncoder.class));
    }

    private AuthService service(
            UtilisateurRepository users,
            PasswordResetTokenRepository resetTokens,
            RefreshTokenRepository refreshTokens,
            ApplicationEventPublisher events,
            PasswordEncoder encoder) {
        return new AuthService(
                users,
                mock(RoleRepository.class),
                encoder,
                mock(JwtService.class),
                mock(AuthenticationManager.class),
                resetTokens,
                refreshTokens,
                mock(EmailVerificationTokenRepository.class),
                mock(NotificationService.class),
                events,
                mock(DocumentLivreurRepository.class));
    }

    private void setField(AuthService service, String fieldName, Object value) throws Exception {
        Field field = AuthService.class.getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(service, value);
    }
}
