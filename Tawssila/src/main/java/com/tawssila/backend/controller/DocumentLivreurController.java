package com.tawssila.backend.controller;

import com.tawssila.backend.dto.DocumentResponse;
import com.tawssila.backend.service.DocumentLivreurService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class DocumentLivreurController {

    private final DocumentLivreurService documentService;

    @PostMapping(value = "/api/livreur/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public DocumentResponse uploader(Authentication authentication,
                                     @RequestParam String type,
                                     @RequestParam("file") MultipartFile file) throws IOException {
        return documentService.uploader(authentication.getName(), type, file);
    }

    @GetMapping("/api/livreur/documents")
    public List<DocumentResponse> mesDocuments(Authentication authentication) {
        return documentService.mesDocuments(authentication.getName());
    }

    @DeleteMapping("/api/livreur/documents/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(Authentication authentication, @PathVariable Long id) throws IOException {
        documentService.supprimer(authentication.getName(), id);
    }

    @GetMapping("/api/dispatcher/livreurs/{id}/documents")
    public List<DocumentResponse> documentsDe(@PathVariable Long id) {
        return documentService.documentsDe(id);
    }
}
