package com.tawssila.backend.service;

import com.tawssila.backend.entity.Client;
import com.tawssila.backend.entity.Commande;
import com.tawssila.backend.entity.Facture;
import com.tawssila.backend.entity.PlatformSettings;
import com.tawssila.backend.entity.Zone;
import com.tawssila.backend.repository.ClientRepository;
import com.tawssila.backend.repository.CommandeRepository;
import com.tawssila.backend.repository.FactureRepository;
import com.tawssila.backend.repository.PaiementRepository;
import com.tawssila.backend.repository.PlatformSettingsRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.junit.jupiter.api.Test;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class FactureServiceTest {

    @Test
    void generatedInvoiceContainsTawssilaLogoInBrandColors() throws IOException {
        ClientRepository clients = mock(ClientRepository.class);
        FactureRepository invoices = mock(FactureRepository.class);
        PlatformSettingsRepository settingsRepository = mock(PlatformSettingsRepository.class);
        PaiementRepository payments = mock(PaiementRepository.class);

        Client client = new Client();
        client.setId(7L);
        client.setNom("Client test");
        client.setEmail("client@example.com");

        Zone zone = new Zone();
        zone.setNom("Casablanca");

        Commande order = new Commande();
        order.setId(19L);
        order.setClient(client);
        order.setZone(zone);
        order.setAdresseDepart("Adresse depart");
        order.setAdresseArrivee("Adresse arrivee");

        Facture invoice = new Facture();
        invoice.setId(31L);
        invoice.setReference("FAC-2026-000019");
        invoice.setCommande(order);
        invoice.setMontant(new BigDecimal("125.00"));
        invoice.setIssuedAt(Instant.parse("2026-12-08T12:00:00Z"));

        PlatformSettings settings = new PlatformSettings();
        settings.setLegalName("Tawssila SARL");
        settings.setLegalAddress("Casablanca");
        settings.setIce("ICE123");
        settings.setTaxIdentifier("IF123");
        settings.setTradeRegister("RC123");

        when(clients.findByEmail(client.getEmail())).thenReturn(Optional.of(client));
        when(invoices.findById(invoice.getId())).thenReturn(Optional.of(invoice));
        when(settingsRepository.findById(1L)).thenReturn(Optional.of(settings));
        when(payments.findByCommandeId(order.getId())).thenReturn(Optional.empty());

        FactureService service = new FactureService(
                invoices, mock(CommandeRepository.class), payments, clients, settingsRepository);
        byte[] pdf = service.pdfForClient(client.getEmail(), invoice.getId());

        try (var document = Loader.loadPDF(pdf)) {
            BufferedImage page = new PDFRenderer(document).renderImage(0);
            assertTrue(hasColor(page, 52, 42, 84, 78, 30, 58, 138));
            assertTrue(hasColor(page, 52, 42, 84, 78, 249, 115, 22));
        }
    }

    private boolean hasColor(BufferedImage image, int minX, int minY, int maxX, int maxY,
                             int red, int green, int blue) {
        for (int y = minY; y < maxY; y++) {
            for (int x = minX; x < maxX; x++) {
                int pixel = image.getRGB(x, y);
                if (((pixel >>> 16) & 0xFF) == red
                        && ((pixel >>> 8) & 0xFF) == green
                        && (pixel & 0xFF) == blue) {
                    return true;
                }
            }
        }
        return false;
    }
}
