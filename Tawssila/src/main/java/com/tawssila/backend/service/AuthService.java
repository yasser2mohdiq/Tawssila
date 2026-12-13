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
import com.tawssila.backend.repository.DocumentLivreurRepository;
import com.tawssila.backend.repository.PasswordResetTokenRepository;
import com.tawssila.backend.repository.RefreshTokenRepository;
import com.tawssila.backend.repository.RoleRepository;
import com.tawssila.backend.repository.UtilisateurRepository;
import com.tawssila.backend.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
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
    private final ApplicationEventPublisher eventPublisher;
    private final DocumentLivreurRepository documentLivreurRepository;

    @Value("${app.frontend-url:http://localhost:4200}")
    private String frontendUrl;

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
    public void changePassword(String email, ChangePasswordRequest request) {
        Utilisateur utilisateur = utilisateurRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
        if (!passwordEncoder.matches(request.motDePasseActuel(), utilisateur.getMotDePasse())) {
            throw new InvalidRoleException("Le mot de passe actuel est incorrect");
        }

        utilisateur.setMotDePasse(passwordEncoder.encode(request.nouveauMotDePasse()));
        utilisateurRepository.save(utilisateur);

        var refreshTokens = refreshTokenRepository.findByUtilisateurId(utilisateur.getId());
        refreshTokens.forEach(token -> token.setRevoked(true));
        refreshTokenRepository.saveAll(refreshTokens);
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
            livreur.setDisponible(false);
            livreur.setActif(false);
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
        if (actif && utilisateur instanceof Livreur livreur) {
            var uploadedTypes = documentLivreurRepository
                    .findByLivreurIdOrderByUploadedAtDesc(livreur.getId()).stream()
                    .map(document -> document.getType())
                    .collect(java.util.stream.Collectors.toSet());
            var missingTypes = DocumentLivreurService.TYPES_REQUIS.stream()
                    .filter(type -> !uploadedTypes.contains(type))
                    .toList();
            if (!missingTypes.isEmpty()) {
                throw new InvalidRoleException(
                        "Activation impossible. Documents manquants : " + String.join(", ", missingTypes));
            }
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
        String message = "Si le compte existe, un lien de réinitialisation a été envoyé";
        return utilisateurRepository.findByEmail(request.email())
                .map(u -> {
                    var activeTokens = passwordResetTokenRepository
                            .findByUtilisateurIdAndUsedFalse(u.getId());
                    activeTokens.forEach(token -> token.setUsed(true));
                    passwordResetTokenRepository.saveAll(activeTokens);

                    PasswordResetToken t = new PasswordResetToken();
                    t.setUtilisateur(u);
                    t.setToken(UUID.randomUUID().toString().replace("-", ""));
                    t.setExpiresAt(Instant.now().plus(Duration.ofHours(1)));
                    passwordResetTokenRepository.save(t);
                    String baseUrl = frontendUrl.endsWith("/")
                            ? frontendUrl.substring(0, frontendUrl.length() - 1)
                            : frontendUrl;
                    String resetUrl = baseUrl + "/reset-password?token=" + t.getToken();
                    eventPublisher.publishEvent(new NotificationDeliveryEvent(
                            u.getEmail(),
                            null,
                            "REINITIALISATION_MOT_DE_PASSE",
                            "Utilisez ce lien pour choisir un nouveau mot de passe : " + resetUrl
                                    + "\nCe lien expire dans une heure."));
                    return new ForgotPasswordResponse(message, null);
                })
                .orElseGet(() -> new ForgotPasswordResponse(message, null));
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        PasswordResetToken t = passwordResetTokenRepository.findByToken(request.token())
                .orElseThrow(() -> new ResourceNotFoundException("Token invalide"));
        if (t.isUsed() || !t.getExpiresAt().isAfter(Instant.now())) {
            throw new InvalidRoleException("Token expiré ou déjà utilisé");
        }
        Utilisateur u = t.getUtilisateur();
        u.setMotDePasse(passwordEncoder.encode(request.motDePasse()));
        utilisateurRepository.save(u);
        t.setUsed(true);
        passwordResetTokenRepository.save(t);

        var refreshTokens = refreshTokenRepository.findByUtilisateurId(u.getId());
        refreshTokens.forEach(token -> token.setRevoked(true));
        refreshTokenRepository.saveAll(refreshTokens);

        var otherResetTokens = passwordResetTokenRepository
                .findByUtilisateurIdAndUsedFalse(u.getId());
        otherResetTokens.forEach(token -> token.setUsed(true));
        passwordResetTokenRepository.saveAll(otherResetTokens);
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
        return new AuthResponse(
                token, refreshToken, utilisateur.getEmail(), utilisateur.getNom(), role, utilisateur.isActif());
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
