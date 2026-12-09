package com.tawssila.backend.service;

import com.tawssila.backend.dto.DeliveryProofResponse;
import com.tawssila.backend.entity.Commande;
import com.tawssila.backend.entity.DeliveryProof;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.enums.StatutCommande;
import com.tawssila.backend.exception.InvalidCommandeStateException;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.DeliveryProofRepository;
import com.tawssila.backend.repository.LivreurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Iterator;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DeliveryProofService {

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;
    private static final String SIGNATURE = "signature";
    private static final String PHOTO = "photo";

    private final DeliveryProofRepository proofRepository;
    private final CommandeRepository commandeRepository;
    private final LivreurRepository livreurRepository;

    @Value("${app.uploads.dir:uploads}")
    private String uploadsDir;

    @Transactional
    public DeliveryProofResponse upload(String livreurEmail, Long commandeId,
                                        MultipartFile signature, MultipartFile photo) throws IOException {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        Commande commande = commandeRepository.findById(commandeId)
                .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable"));
        ensureAssignedTo(commande, livreur);

        var existing = proofRepository.findByCommandeId(commandeId);
        if (existing.isPresent()) return toResponse(existing.get());
        if (commande.getStatut() != StatutCommande.EN_COURS) {
            throw new InvalidCommandeStateException("La preuve est réservée aux livraisons en cours");
        }

        validateImage(signature, true);
        validateImage(photo, false);

        Path directory = Paths.get(uploadsDir, "preuves-livraison", commandeId.toString())
                .toAbsolutePath().normalize();
        Files.createDirectories(directory);
        Path signaturePath = directory.resolve(UUID.randomUUID() + ".png");
        Path photoPath = directory.resolve(UUID.randomUUID() + extension(photo.getContentType()));
        try {
            signature.transferTo(signaturePath);
            photo.transferTo(photoPath);

            DeliveryProof proof = new DeliveryProof();
            proof.setCommande(commande);
            proof.setSignaturePath(signaturePath.toString());
            proof.setPhotoPath(photoPath.toString());
            proof.setSignatureContentType("image/png");
            proof.setPhotoContentType(photo.getContentType().toLowerCase(Locale.ROOT));
            return toResponse(proofRepository.save(proof));
        } catch (IOException | RuntimeException exception) {
            deleteAfterFailure(signaturePath, exception);
            deleteAfterFailure(photoPath, exception);
            throw exception;
        }
    }

    @Transactional(readOnly = true)
    public DeliveryProofResponse getForClient(String clientEmail, Long commandeId) {
        Commande commande = findCommande(commandeId);
        if (!commande.getClient().getEmail().equalsIgnoreCase(clientEmail)) {
            throw new ResourceNotFoundException("Preuve introuvable");
        }
        return toResponse(findProof(commandeId));
    }

    @Transactional(readOnly = true)
    public DeliveryProofResponse getForDispatcher(Long commandeId) {
        findCommande(commandeId);
        return toResponse(findProof(commandeId));
    }

    @Transactional(readOnly = true)
    public ProofResource resourceForClient(String clientEmail, Long commandeId, String kind) {
        Commande commande = findCommande(commandeId);
        if (!commande.getClient().getEmail().equalsIgnoreCase(clientEmail)) {
            throw new ResourceNotFoundException("Preuve introuvable");
        }
        return resource(findProof(commandeId), kind);
    }

    @Transactional(readOnly = true)
    public ProofResource resourceForDispatcher(Long commandeId, String kind) {
        findCommande(commandeId);
        return resource(findProof(commandeId), kind);
    }

    private ProofResource resource(DeliveryProof proof, String kind) {
        Path path = switch (kind) {
            case PHOTO -> Paths.get(proof.getPhotoPath()).toAbsolutePath().normalize();
            case SIGNATURE -> Paths.get(proof.getSignaturePath()).toAbsolutePath().normalize();
            default -> throw new IllegalArgumentException("Type de preuve invalide");
        };
        if (!Files.isRegularFile(path)) {
            throw new ResourceNotFoundException("Fichier de preuve introuvable");
        }
        String contentType = PHOTO.equals(kind) ? proof.getPhotoContentType() : proof.getSignatureContentType();
        return new ProofResource(new FileSystemResource(path), contentType);
    }

    private void validateImage(MultipartFile file, boolean signature) throws IOException {
        if (file == null || file.isEmpty() || file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("Chaque preuve doit être une image de 5 Mo maximum");
        }
        String contentType = file.getContentType();
        if (signature ? !"image/png".equalsIgnoreCase(contentType)
                : !("image/png".equalsIgnoreCase(contentType)
                || "image/jpeg".equalsIgnoreCase(contentType))) {
            throw new IllegalArgumentException(signature
                    ? "La signature doit être au format PNG"
                    : "La photo doit être au format PNG ou JPEG");
        }
        try (InputStream input = file.getInputStream();
             ImageInputStream image = ImageIO.createImageInputStream(input)) {
            if (image == null) {
                throw new IllegalArgumentException("Le fichier envoyé n’est pas une image valide");
            }
            Iterator<ImageReader> readers = ImageIO.getImageReaders(image);
            if (!readers.hasNext()) {
                throw new IllegalArgumentException("Le fichier envoyé n’est pas une image valide");
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(image, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                String actualFormat = reader.getFormatName();
                boolean png = "png".equalsIgnoreCase(actualFormat);
                boolean jpeg = "jpeg".equalsIgnoreCase(actualFormat)
                        || "jpg".equalsIgnoreCase(actualFormat);
                if (signature ? !png : !(png || jpeg)) {
                    throw new IllegalArgumentException("Le format réel de l’image ne correspond pas au format accepté");
                }
                if (width < 1 || height < 1 || width > 4096 || height > 4096) {
                    throw new IllegalArgumentException("La résolution de l’image ne doit pas dépasser 4096 × 4096");
                }
            } finally {
                reader.dispose();
            }
        }
    }

    private void deleteAfterFailure(Path path, Exception cause) {
        try {
            Files.deleteIfExists(path);
        } catch (IOException cleanupFailure) {
            cause.addSuppressed(cleanupFailure);
        }
    }

    private static String extension(String contentType) {
        return "image/png".equalsIgnoreCase(contentType) ? ".png" : ".jpg";
    }

    private void ensureAssignedTo(Commande commande, Livreur livreur) {
        if (commande.getLivreur() == null || !commande.getLivreur().getId().equals(livreur.getId())) {
            throw new ResourceNotFoundException("Commande introuvable pour ce livreur");
        }
    }

    private Commande findCommande(Long commandeId) {
        return commandeRepository.findById(commandeId)
                .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable"));
    }

    private DeliveryProof findProof(Long commandeId) {
        return proofRepository.findByCommandeId(commandeId)
                .orElseThrow(() -> new ResourceNotFoundException("Preuve de livraison introuvable"));
    }

    private DeliveryProofResponse toResponse(DeliveryProof proof) {
        return new DeliveryProofResponse(proof.getCommande().getId(), proof.getUploadedAt());
    }

    public record ProofResource(Resource resource, String contentType) {
    }
}
