package com.tawssila.backend.service;

import com.tawssila.backend.dto.DocumentResponse;
import com.tawssila.backend.entity.DocumentLivreur;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.DocumentLivreurRepository;
import com.tawssila.backend.repository.LivreurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DocumentLivreurService {

    private final DocumentLivreurRepository documentRepository;
    private final LivreurRepository livreurRepository;
    private final NotificationService notificationService;

    @Value("${app.uploads.dir:uploads}")
    private String uploadsDir;

    @Transactional
    public DocumentResponse uploader(String livreurEmail, String type, MultipartFile file) throws IOException {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        if (file.isEmpty()) {
            throw new IllegalArgumentException("Fichier vide");
        }

        String original = Paths.get(file.getOriginalFilename() != null ? file.getOriginalFilename() : "document").getFileName().toString();
        String storedName = livreur.getId() + "_" + UUID.randomUUID() + "_" + original;
        Path dir = Paths.get(uploadsDir, "livreurs", String.valueOf(livreur.getId())).toAbsolutePath().normalize();
        Files.createDirectories(dir);
        Path target = dir.resolve(storedName);
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        }

        DocumentLivreur doc = new DocumentLivreur();
        doc.setLivreur(livreur);
        doc.setType(type != null && !type.isBlank() ? type : "AUTRE");
        doc.setNomFichier(original);
        doc.setCheminFichier(target.toString());
        DocumentResponse response = toResponse(documentRepository.save(doc));
        notificationService.notifierAdminsEtDispatchers(
                "DOCUMENT_LIVREUR",
                livreur.getNom() + " a déposé un document (" + doc.getType() + " : " + original + ")"
        );
        return response;
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> mesDocuments(String livreurEmail) {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        return documentRepository.findByLivreurIdOrderByUploadedAtDesc(livreur.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> documentsDe(Long livreurId) {
        return documentRepository.findByLivreurIdOrderByUploadedAtDesc(livreurId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public void supprimer(String livreurEmail, Long id) throws IOException {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        DocumentLivreur doc = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document introuvable: " + id));
        if (!doc.getLivreur().getId().equals(livreur.getId())) {
            throw new ResourceNotFoundException("Document introuvable");
        }
        Files.deleteIfExists(Paths.get(doc.getCheminFichier()));
        documentRepository.delete(doc);
    }

    private DocumentResponse toResponse(DocumentLivreur d) {
        return new DocumentResponse(d.getId(), d.getType(), d.getNomFichier(), d.getUploadedAt());
    }
}
