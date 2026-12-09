package com.tawssila.backend.service;

import com.tawssila.backend.dto.NotificationResponse;
import com.tawssila.backend.entity.Notification;
import com.tawssila.backend.entity.PlatformSettings;
import com.tawssila.backend.entity.Utilisateur;
import com.tawssila.backend.enums.RoleNom;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.NotificationRepository;
import com.tawssila.backend.repository.PlatformSettingsRepository;
import com.tawssila.backend.repository.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final PlatformSettingsRepository platformSettingsRepository;
    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    public void notifier(Utilisateur utilisateur, String type, String message) {
        boolean notificationsEnabled = platformSettingsRepository.findById(1L)
                .map(PlatformSettings::isInAppNotificationsEnabled)
                .orElse(true);
        if (utilisateur == null) return;
        if (notificationsEnabled) {
            Notification n = new Notification();
            n.setUtilisateur(utilisateur);
            n.setType(type);
            n.setMessage(message);
            notificationRepository.save(n);
        }
        eventPublisher.publishEvent(new NotificationDeliveryEvent(
                utilisateur.getEmail(), utilisateur.getTelephone(), type, message));
    }

    @Transactional
    public void notifierAdmins(String type, String message) {
        utilisateurRepository.findByRoleNomIn(List.of(RoleNom.ADMIN))
                .forEach(u -> notifier(u, type, message));
    }

    @Transactional
    public void notifierAdminsEtDispatchers(String type, String message) {
        utilisateurRepository.findByRoleNomIn(List.of(RoleNom.ADMIN, RoleNom.DISPATCHER))
                .forEach(u -> notifier(u, type, message));
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> mesNotifications(String email) {
        Utilisateur u = findUser(email);
        return notificationRepository.findByUtilisateurIdOrderByCreatedAtDesc(u.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long nonLues(String email) {
        Utilisateur u = findUser(email);
        return notificationRepository.countByUtilisateurIdAndLueFalse(u.getId());
    }

    @Transactional
    public NotificationResponse marquerLue(String email, Long id) {
        Utilisateur u = findUser(email);
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification introuvable: " + id));
        if (!n.getUtilisateur().getId().equals(u.getId())) {
            throw new ResourceNotFoundException("Notification introuvable");
        }
        n.setLue(true);
        return toResponse(notificationRepository.save(n));
    }

    @Transactional
    public void toutMarquerLu(String email) {
        Utilisateur u = findUser(email);
        notificationRepository.findByUtilisateurIdOrderByCreatedAtDesc(u.getId()).stream()
                .filter(n -> !n.isLue())
                .forEach(n -> {
                    n.setLue(true);
                    notificationRepository.save(n);
                });
    }

    private Utilisateur findUser(String email) {
        return utilisateurRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable"));
    }

    private NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(n.getId(), n.getType(), n.getMessage(), n.isLue(), n.getCreatedAt());
    }
}
