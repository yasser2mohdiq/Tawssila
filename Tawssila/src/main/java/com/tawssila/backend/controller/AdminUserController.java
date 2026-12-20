package com.tawssila.backend.controller;

import com.tawssila.backend.dto.CreateUserRequest;
import com.tawssila.backend.dto.DocumentFile;
import com.tawssila.backend.dto.DocumentResponse;
import com.tawssila.backend.dto.UserResponse;
import com.tawssila.backend.service.AuthService;
import com.tawssila.backend.service.DocumentLivreurService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.core.io.Resource;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class AdminUserController {

    private final AuthService authService;
    private final DocumentLivreurService documentLivreurService;

    @GetMapping
    public List<UserResponse> listUsers() {
        return authService.listUsers();
    }

    @PatchMapping("/{id}/actif")
    public UserResponse setActive(@PathVariable Long id,
                                  @RequestParam boolean actif,
                                  Authentication authentication) {
        return authService.setUserActive(id, actif, authentication.getName());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse createUser(@Valid @RequestBody CreateUserRequest request) {
        return authService.createUser(request);
    }

    @GetMapping("/livreurs/{id}/documents")
    public List<DocumentResponse> courierDocuments(@PathVariable Long id) {
        return documentLivreurService.documentsDe(id);
    }

    @GetMapping("/livreurs/{id}/documents/{documentId}/file")
    public org.springframework.http.ResponseEntity<Resource> courierDocumentFile(
            @PathVariable Long id,
            @PathVariable Long documentId) throws java.io.IOException {
        DocumentFile file = documentLivreurService.fichierDe(id, documentId);
        return org.springframework.http.ResponseEntity.ok()
                .contentType(file.mediaType())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(file.filename(), java.nio.charset.StandardCharsets.UTF_8).build().toString())
                .body(file.resource());
    }
}
