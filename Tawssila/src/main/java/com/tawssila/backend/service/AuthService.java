package com.tawssila.backend.service;

import com.tawssila.backend.dto.*;
import com.tawssila.backend.entity.Client;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.entity.EmailVerificationToken;
import com.tawssila.backend.entity.PasswordResetToken;
import com.tawssila.backend.entity.RefreshToken;
import com.tawssila.backend.entity.Role;
import com.tawssila.backend.entity.Utilisateur;
import com.tawssila.backend.enums.RoleNom;
import com.tawssila.backend.exception.EmailAlreadyUsedException;
import com.tawssila.backend.exception.InvalidRoleException;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.EmailVerificationTokenRepository;
import com.tawssila.backend.repository.PasswordResetTokenRepository;
import com.tawssila.backend.repository.RefreshTokenRepository;
import com.tawssila.backend.repository.RoleRepository;
import com.tawssila.backend.repository.UtilisateurRepository;
import com.tawssila.backend.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UtilisateurRepository utilisateurRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final EmailVerificationTokenRepository emailVerificationTokenRepository;
    private final NotificationService notificationService;

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        ensureEmailAvailable(request.email());

        boolean livreur = "LIVREUR".equalsIgnoreCase(request.role());
        Role userRole = findRole(livreur ? RoleNom.LIVREUR : RoleNom.CLIENT);

        Utilisateur utilisateur;
        if (livreur) {
            Livreur l = new Livreur();
            l.setCin(request.cin());
            l.setDisponible(false);
            l.setActif(false);
            utilisateur = l;
        } else {
            Client client = new Client();
            client.setAdresse(request.adresse());
            utilisateur = client;
        }

        utilisateur.setNom(request.nom());
        utilisateur.setEmail(request.email());
        utilisateur.setMotDePasse(passwordEncoder.encode(request.motDePasse()));
        utilisateur.setTelephone(request.telephone());
        utilisateur.setRole(userRole);

        utilisateurRepository.save(utilisateur);
        notificationService.notifierAdmins(
                "NOUVEL_UTILISATEUR",
                livreur
                        ? "Nouveau livreur inscrit (" + utilisateur.getNom() + ") — en attente d'activation."
                        : "Nouveau client inscrit : " + utilisateur.getNom()
        );
        return toAuthResponse(utilisateur);
    }

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email(), request.motDePasse()));

        Utilisateur utilisateur = utilisateurRepository.findByEmail(request.email())
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
        return toAuthResponse(utilisateur);
    }

    @Transactional(readOnly = true)
    public UserResponse me(String email) {
        Utilisateur utilisateur = utilisateurRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
        return toUserResponse(utilisateur);
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        RoleNom roleNom = request.role();
        if (roleNom == RoleNom.CLIENT) {
            throw new InvalidRoleException("Utilisez /api/auth/register pour créer un CLIENT");
        }
        if (roleNom != RoleNom.ADMIN && roleNom != RoleNom.DISPATCHER && roleNom != RoleNom.LIVREUR) {
            throw new InvalidRoleException("Rôle non autorisé: " + roleNom);
        }

        ensureEmailAvailable(request.email());
        Role role = findRole(roleNom);

        Utilisateur utilisateur;
        if (roleNom == RoleNom.LIVREUR) {
            Livreur livreur = new Livreur();
            livreur.setDisponible(true);
            utilisateur = livreur;
        } else {
            utilisateur = new Utilisateur();
        }

        utilisateur.setNom(request.nom());
        utilisateur.setEmail(request.email());
        utilisateur.setMotDePasse(passwordEncoder.encode(request.motDePasse()));
        utilisateur.setTelephone(request.telephone());
        utilisateur.setRole(role);

        utilisateurRepository.save(utilisateur);
        return toUserResponse(utilisateur);
    }

    @Transactional(readOnly = true)
    public java.util.List<UserResponse> listUsers() {
        return utilisateurRepository.findAll().stream()
                .map(this::toUserResponse)
                .toList();
    }

    @Transactional
    public UserResponse setUserActive(Long id, boolean actif, String currentEmail) {
        Utilisateur utilisateur = utilisateurRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable: " + id));
        if (utilisateur.getEmail().equals(currentEmail) && !actif) {
            throw new InvalidRoleException("Vous ne pouvez pas désactiver votre propre compte");
        }
        utilisateur.setActif(actif);
        if (actif && utilisateur instanceof Livreur livreur) {
            livreur.setDisponible(true);
        }
        utilisateurRepository.save(utilisateur);
        notificationService.notifier(
                utilisateur,
                actif ? "COMPTE_ACTIVE" : "COMPTE_DESACTIVE",
                actif ? "Votre compte Tawssila a été activé par l'administrateur." : "Votre compte Tawssila a été désactivé."
        );
        return toUserResponse(utilisateur);
    }

    @Transactional
    public ForgotPasswordResponse forgotPassword(ForgotPasswordRequest request) {
        return utilisateurRepository.findByEmail(request.email())
                .map(u -> {
                    PasswordResetToken t = new PasswordResetToken();
                    t.setUtilisateur(u);
                    t.setToken(UUID.randomUUID().toString().replace("-", ""));
                    t.setExpiresAt(Instant.now().plus(Duration.ofHours(1)));
                    passwordResetTokenRepository.save(t);
                    return new ForgotPasswordResponse(
                            "Si le compte existe, un lien de réinitialisation a été envoyé",
                            t.getToken());
                })
                .orElseGet(() -> new ForgotPasswordResponse(
                        "Si le compte existe, un lien de réinitialisation a été envoyé", null));
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        PasswordResetToken t = passwordResetTokenRepository.findByToken(request.token())
                .orElseThrow(() -> new ResourceNotFoundException("Token invalide"));
        if (t.isUsed() || t.getExpiresAt().isBefore(Instant.now())) {
            throw new InvalidRoleException("Token expiré ou déjà utilisé");
        }
        Utilisateur u = t.getUtilisateur();
        u.setMotDePasse(passwordEncoder.encode(request.motDePasse()));
        utilisateurRepository.save(u);
        t.setUsed(true);
        passwordResetTokenRepository.save(t);
    }

    private void ensureEmailAvailable(String email) {
        if (utilisateurRepository.existsByEmail(email)) {
            throw new EmailAlreadyUsedException(email);
        }
    }

    private Role findRole(RoleNom nom) {
        return roleRepository.findByNom(nom)
                .orElseThrow(() -> new ResourceNotFoundException("Rôle introuvable: " + nom));
    }

    private AuthResponse toAuthResponse(Utilisateur utilisateur) {
        String role = utilisateur.getRole().getNom().name();
        String token = jwtService.generateToken(utilisateur.getEmail(), role);
        String refreshToken = genererRefreshToken(utilisateur);
        return new AuthResponse(token, refreshToken, utilisateur.getEmail(), utilisateur.getNom(), role);
    }

    private String genererRefreshToken(Utilisateur utilisateur) {
        RefreshToken rt = new RefreshToken();
        rt.setUtilisateur(utilisateur);
        rt.setToken(UUID.randomUUID().toString().replace("-", ""));
        rt.setExpiresAt(Instant.now().plus(Duration.ofDays(30)));
        refreshTokenRepository.save(rt);
        return rt.getToken();
    }

    @Transactional
    public AuthResponse refresh(RefreshRequest request) {
        RefreshToken rt = refreshTokenRepository.findByToken(request.refreshToken())
                .orElseThrow(() -> new ResourceNotFoundException("Refresh token invalide"));
        if (rt.isRevoked() || rt.getExpiresAt().isBefore(Instant.now())) {
            throw new InvalidRoleException("Refresh token expiré ou révoqué");
        }
        Utilisateur u = rt.getUtilisateur();
        rt.setRevoked(true);
        refreshTokenRepository.save(rt);
        return toAuthResponse(u);
    }

    @Transactional
    public void logout(String refreshToken) {
        refreshTokenRepository.findByToken(refreshToken).ifPresent(rt -> {
            rt.setRevoked(true);
            refreshTokenRepository.save(rt);
        });
    }

    @Transactional
    public ForgotPasswordResponse sendVerification(String email) {
        return utilisateurRepository.findByEmail(email)
                .map(u -> {
                    EmailVerificationToken t = new EmailVerificationToken();
                    t.setUtilisateur(u);
                    t.setToken(UUID.randomUUID().toString().replace("-", ""));
                    t.setExpiresAt(Instant.now().plus(Duration.ofHours(24)));
                    emailVerificationTokenRepository.save(t);
                    return new ForgotPasswordResponse(
                            "Si le compte existe, un email de vérification a été envoyé",
                            t.getToken());
                })
                .orElseGet(() -> new ForgotPasswordResponse(
                        "Si le compte existe, un email de vérification a été envoyé", null));
    }

    @Transactional
    public void verifyEmail(VerifyEmailRequest request) {
        EmailVerificationToken t = emailVerificationTokenRepository.findByToken(request.token())
                .orElseThrow(() -> new ResourceNotFoundException("Token invalide"));
        if (t.isUsed() || t.getExpiresAt().isBefore(Instant.now())) {
            throw new InvalidRoleException("Token expiré ou déjà utilisé");
        }
        Utilisateur u = t.getUtilisateur();
        u.setEmailVerifie(true);
        utilisateurRepository.save(u);
        t.setUsed(true);
        emailVerificationTokenRepository.save(t);
    }

    private UserResponse toUserResponse(Utilisateur utilisateur) {
        return new UserResponse(
                utilisateur.getId(),
                utilisateur.getEmail(),
                utilisateur.getNom(),
                utilisateur.getTelephone(),
                utilisateur.getRole().getNom().name(),
                utilisateur.isActif(),
                utilisateur.isEmailVerifie());
    }
}
