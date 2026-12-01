package com.tawssila.backend.service;

import com.tawssila.backend.dto.*;
import com.tawssila.backend.entity.Client;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.entity.PasswordResetToken;
import com.tawssila.backend.entity.Role;
import com.tawssila.backend.entity.Utilisateur;
import com.tawssila.backend.enums.RoleNom;
import com.tawssila.backend.exception.EmailAlreadyUsedException;
import com.tawssila.backend.exception.InvalidRoleException;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.PasswordResetTokenRepository;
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

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        ensureEmailAvailable(request.email());

        Role clientRole = findRole(RoleNom.CLIENT);
        Client client = new Client();
        client.setNom(request.nom());
        client.setEmail(request.email());
        client.setMotDePasse(passwordEncoder.encode(request.motDePasse()));
        client.setTelephone(request.telephone());
        client.setAdresse(request.adresse());
        client.setRole(clientRole);

        utilisateurRepository.save(client);
        return toAuthResponse(client);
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
        utilisateurRepository.save(utilisateur);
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
        return new AuthResponse(token, utilisateur.getEmail(), utilisateur.getNom(), role);
    }

    private UserResponse toUserResponse(Utilisateur utilisateur) {
        return new UserResponse(
                utilisateur.getId(),
                utilisateur.getEmail(),
                utilisateur.getNom(),
                utilisateur.getTelephone(),
                utilisateur.getRole().getNom().name(),
                utilisateur.isActif());
    }
}
