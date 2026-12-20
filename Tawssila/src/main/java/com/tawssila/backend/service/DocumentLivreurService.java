package com.tawssila.backend.service;

import com.tawssila.backend.dto.DocumentResponse;
import com.tawssila.backend.dto.DocumentFile;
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
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DocumentLivreurService {

    public static final Set<String> TYPES_REQUIS =
            Set.of("CIN", "PERMIS_CONDUIRE", "CARTE_GRISE", "ASSURANCE");
    private static final long MAX_DOCUMENT_SIZE = 5L * 1024 * 1024;

    private final DocumentLivreurRepository documentRepository;
    private final LivreurRepository livreurRepository;
    private final NotificationService notificationService;

    @Value("${app.uploads.dir:uploads}")
    private String uploadsDir;

    @Transactional
    public DocumentResponse uploader(String livreurEmail, String type, MultipartFile file) throws IOException {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        validerDocument(type, file);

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
        doc.setType(type.trim().toUpperCase(Locale.ROOT));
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

    @Transactional(readOnly = true)
    public DocumentFile fichierDe(Long livreurId, Long documentId) throws IOException {
        DocumentLivreur doc = documentRepository.findById(documentId)
                .filter(document -> document.getLivreur().getId().equals(livreurId))
                .orElseThrow(() -> new ResourceNotFoundException("Document introuvable"));
        Path path = Paths.get(doc.getCheminFichier()).toAbsolutePath().normalize();
        if (!Files.isRegularFile(path)) {
            throw new ResourceNotFoundException("Fichier du document introuvable");
        }
        Resource resource = new FileSystemResource(path);
        MediaType mediaType = MediaTypeFactory.getMediaType(doc.getNomFichier())
                .orElse(MediaType.APPLICATION_OCTET_STREAM);
        return new DocumentFile(resource, doc.getNomFichier(), mediaType);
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

    private void validerDocument(String type, MultipartFile file) throws IOException {
        if (type == null || !TYPES_REQUIS.contains(type.trim().toUpperCase(Locale.ROOT))) {
            throw new IllegalArgumentException("Type de document non autorisé");
        }
        if (file.isEmpty()) {
            throw new IllegalArgumentException("Fichier vide");
        }
        if (file.getSize() > MAX_DOCUMENT_SIZE) {
            throw new IllegalArgumentException("Le document ne doit pas dépasser 5 Mo");
        }

        String filename = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        String extension = filename.substring(filename.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        byte[] header = new byte[8];
        int bytesRead;
        try (InputStream input = file.getInputStream()) {
            bytesRead = input.readNBytes(header, 0, header.length);
        }
        boolean validPdf = "pdf".equals(extension) && bytesRead >= 5
                && header[0] == '%' && header[1] == 'P' && header[2] == 'D' && header[3] == 'F' && header[4] == '-';
        boolean validPng = "png".equals(extension) && bytesRead == 8
                && Arrays.equals(header, new byte[] {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A});
        boolean validJpeg = ("jpg".equals(extension) || "jpeg".equals(extension))
                && bytesRead >= 3 && header[0] == (byte) 0xFF && header[1] == (byte) 0xD8
                && header[2] == (byte) 0xFF;
        if (!validPdf && !validPng && !validJpeg) {
            throw new IllegalArgumentException("Format non pris en charge. Utilisez un PDF, PNG ou JPG valide.");
        }
    }
}
