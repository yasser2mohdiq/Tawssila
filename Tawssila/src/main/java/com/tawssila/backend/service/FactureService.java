package com.tawssila.backend.service;

import com.tawssila.backend.dto.FactureResponse;
import com.tawssila.backend.entity.Commande;
import com.tawssila.backend.entity.Facture;
import com.tawssila.backend.entity.PlatformSettings;
import com.tawssila.backend.enums.StatutCommande;
import com.tawssila.backend.enums.StatutPaiement;
import com.tawssila.backend.exception.InvalidCommandeStateException;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.ClientRepository;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.FactureRepository;
import com.tawssila.backend.repository.PaiementRepository;
import com.tawssila.backend.repository.PlatformSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.text.Normalizer;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.Year;
import java.util.List;

@Service
@RequiredArgsConstructor
public class FactureService {

    private final FactureRepository factureRepository;
    private final CommandeRepository commandeRepository;
    private final PaiementRepository paiementRepository;
    private final ClientRepository clientRepository;
    private final PlatformSettingsRepository settingsRepository;

    @Transactional
    public void creerSiAbsente(Commande commande) {
        if (factureRepository.findByCommandeId(commande.getId()).isPresent()) return;
        Facture facture = new Facture();
        facture.setCommande(commande);
        facture.setMontant(commande.getTarif());
        facture.setIssuedAt(Instant.now());
        facture.setReference("FAC-" + Year.now() + "-" + String.format("%06d", commande.getId()));
        factureRepository.save(facture);
    }

    @Transactional
    public List<FactureResponse> listForClient(String email) {
        var client = clientRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Client introuvable"));
        commandeRepository.findByClientIdOrderByCreeLeDesc(client.getId()).stream()
                .filter(commande -> commande.getStatut() == StatutCommande.LIVREE)
                .forEach(this::creerSiAbsente);
        return factureRepository.findByCommandeClientIdOrderByIssuedAtDesc(client.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public byte[] pdfForClient(String email, Long factureId) throws IOException {
        var client = clientRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Client introuvable"));
        Facture facture = factureRepository.findById(factureId)
                .orElseThrow(() -> new ResourceNotFoundException("Facture introuvable"));
        if (!facture.getCommande().getClient().getId().equals(client.getId())) {
            throw new ResourceNotFoundException("Facture introuvable");
        }
        PlatformSettings settings = settingsRepository.findById(1L)
                .orElseThrow(() -> new InvalidCommandeStateException(
                        "Complétez les informations légales de l’entreprise dans Paramètres"));
        ensureLegalSettings(settings);
        return generatePdf(facture, settings);
    }

    private void ensureLegalSettings(PlatformSettings settings) {
        if (isBlank(settings.getLegalName()) || isBlank(settings.getLegalAddress())
                || isBlank(settings.getIce()) || isBlank(settings.getTaxIdentifier())
                || isBlank(settings.getTradeRegister())) {
            throw new InvalidCommandeStateException(
                    "Complétez le nom légal, l’adresse, l’ICE, l’identifiant fiscal et le registre de commerce dans Paramètres");
        }
    }

    private byte[] generatePdf(Facture facture, PlatformSettings settings) throws IOException {
        Commande commande = facture.getCommande();
        String paymentStatus = paiementRepository.findByCommandeId(commande.getId())
                .map(p -> label(p.getStatut()))
                .orElse("IMPAYE");
        String paymentMode = paiementRepository.findByCommandeId(commande.getId())
                .map(p -> p.getMode().name())
                .orElse("COD");
        try (PDDocument document = new PDDocument();
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            PDPage page = new PDPage(PDRectangle.A4);
            document.addPage(page);
            PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            try (PDPageContentStream content = new PDPageContentStream(document, page)) {
                drawLogo(content, 52, 768);
                text(content, bold, 22, 94, 786, "Tawssila");
                text(content, regular, 10, 94, 769, settings.getLegalName());
                text(content, regular, 10, 52, 747, settings.getLegalAddress());
                text(content, regular, 9, 52, 731, "ICE: " + settings.getIce()
                        + " | IF: " + settings.getTaxIdentifier() + " | RC: " + settings.getTradeRegister());
                if (!isBlank(settings.getVatIdentifier())) {
                    text(content, regular, 9, 52, 716, "TVA: " + settings.getVatIdentifier());
                }
                text(content, bold, 20, 52, 680, "FACTURE " + facture.getReference());
                text(content, regular, 10, 52, 660, "Date: " + LocalDate.ofInstant(
                        facture.getIssuedAt(), ZoneId.systemDefault()));
                text(content, bold, 12, 52, 620, "Client");
                text(content, regular, 10, 52, 603, commande.getClient().getNom());
                text(content, regular, 10, 52, 587, commande.getClient().getEmail());
                text(content, bold, 12, 52, 547, "Commande #" + commande.getId());
                text(content, regular, 10, 52, 527, "Collecte: " + commande.getAdresseDepart());
                text(content, regular, 10, 52, 511, "Livraison: " + commande.getAdresseArrivee());
                text(content, regular, 10, 52, 495, "Zone: " + commande.getZone().getNom());
                text(content, regular, 10, 52, 479, "Paiement: " + paymentMode + " - " + paymentStatus);
                content.moveTo(52, 445);
                content.lineTo(543, 445);
                content.stroke();
                text(content, bold, 12, 52, 423, "Montant total (MAD)");
                text(content, bold, 14, 420, 423, facture.getMontant().toPlainString());
                text(content, regular, 9, 52, 65, "Document emis par Tawssila. Conservez cette facture pour vos dossiers.");
            }
            document.save(output);
            return output.toByteArray();
        }
    }

    private void drawLogo(PDPageContentStream content, float x, float y) throws IOException {
        content.setNonStrokingColor(new Color(30, 58, 138));
        content.moveTo(x, y + 5);
        content.lineTo(x + 21, y + 5);
        content.lineTo(x + 21, y + 18);
        content.lineTo(x, y + 18);
        content.closePath();
        content.fill();

        content.moveTo(x + 21, y + 5);
        content.lineTo(x + 31, y + 5);
        content.lineTo(x + 31, y + 12);
        content.lineTo(x + 27, y + 18);
        content.lineTo(x + 21, y + 18);
        content.closePath();
        content.fill();

        content.setNonStrokingColor(new Color(249, 115, 22));
        content.addRect(x + 3, y + 10, 14, 3);
        content.fill();

        content.setNonStrokingColor(Color.WHITE);
        content.addRect(x + 24, y + 12, 5, 4);
        content.fill();

        content.setNonStrokingColor(new Color(30, 58, 138));
        drawCircle(content, x + 7, y + 5, 3.2f);
        drawCircle(content, x + 25, y + 5, 3.2f);
        content.setNonStrokingColor(Color.BLACK);
    }

    private void drawCircle(PDPageContentStream content, float centerX, float centerY,
                            float radius) throws IOException {
        float control = radius * 0.5522848f;
        content.moveTo(centerX + radius, centerY);
        content.curveTo(centerX + radius, centerY + control, centerX + control, centerY + radius,
                centerX, centerY + radius);
        content.curveTo(centerX - control, centerY + radius, centerX - radius, centerY + control,
                centerX - radius, centerY);
        content.curveTo(centerX - radius, centerY - control, centerX - control, centerY - radius,
                centerX, centerY - radius);
        content.curveTo(centerX + control, centerY - radius, centerX + radius, centerY - control,
                centerX + radius, centerY);
        content.fill();
    }

    private void text(PDPageContentStream content, PDType1Font font, float size,
                      float x, float y, String value) throws IOException {
        content.beginText();
        content.setFont(font, size);
        content.newLineAtOffset(x, y);
        content.showText(normalizeForPdf(value));
        content.endText();
    }

    private String normalizeForPdf(String value) {
        String normalized = Normalizer.normalize(value == null ? "" : value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return normalized.replaceAll("[^\\x20-\\x7E]", "?");
    }

    private String label(StatutPaiement status) {
        return status == StatutPaiement.PAYE ? "PAYE" : "IMPAYE";
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private FactureResponse toResponse(Facture facture) {
        var payment = paiementRepository.findByCommandeId(facture.getCommande().getId());
        return new FactureResponse(
                facture.getId(),
                facture.getReference(),
                facture.getCommande().getId(),
                facture.getIssuedAt(),
                facture.getMontant(),
                payment.map(p -> p.getMode()).orElse(null),
                payment.map(p -> p.getStatut()).orElse(StatutPaiement.IMPAYE));
    }
}
