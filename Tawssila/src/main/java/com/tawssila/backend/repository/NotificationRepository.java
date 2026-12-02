package com.tawssila.backend.repository;

import com.tawssila.backend.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUtilisateurIdOrderByCreatedAtDesc(Long utilisateurId);
    long countByUtilisateurIdAndLueFalse(Long utilisateurId);
}
