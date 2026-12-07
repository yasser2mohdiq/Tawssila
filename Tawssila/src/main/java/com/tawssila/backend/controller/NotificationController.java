package com.tawssila.backend.controller;

import com.tawssila.backend.dto.NotificationResponse;
import com.tawssila.backend.service.NotificationService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public List<NotificationResponse> mesNotifications(Authentication authentication) {
        return notificationService.mesNotifications(authentication.getName());
    }

    @GetMapping("/unread-count")
    public long nonLues(Authentication authentication) {
        return notificationService.nonLues(authentication.getName());
    }

    @PatchMapping("/{id}/lue")
    public NotificationResponse marquerLue(Authentication authentication, @PathVariable Long id) {
        return notificationService.marquerLue(authentication.getName(), id);
    }

    @PostMapping("/tout-marquer-lu")
    public ResponseEntity<Void> toutMarquerLu(Authentication authentication) {
        notificationService.toutMarquerLu(authentication.getName());
        return ResponseEntity.noContent().build();
    }
}
