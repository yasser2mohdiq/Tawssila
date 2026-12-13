package com.tawssila.backend.service;

import com.tawssila.backend.entity.DocumentLivreur;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.repository.DocumentLivreurRepository;
import com.tawssila.backend.repository.LivreurRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class DocumentLivreurServiceTest {

    @TempDir
    Path uploadsDirectory;

    private DocumentLivreurRepository documents;
    private LivreurRepository livreurs;
    private DocumentLivreurService service;

    @BeforeEach
    void setUp() {
        documents = mock(DocumentLivreurRepository.class);
        livreurs = mock(LivreurRepository.class);
        service = new DocumentLivreurService(documents, livreurs, mock(NotificationService.class));
        ReflectionTestUtils.setField(service, "uploadsDir", uploadsDirectory.toString());
        Livreur livreur = new Livreur();
        livreur.setId(18L);
        livreur.setNom("Livreur");
        when(livreurs.findByEmail("driver@example.com")).thenReturn(Optional.of(livreur));
        when(documents.save(any(DocumentLivreur.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void rejectsUnsupportedDocumentTypes() {
        MockMultipartFile file = validPdf();

        assertThrows(IllegalArgumentException.class,
                () -> service.uploader("driver@example.com", "AUTRE", file));

        verifyNoInteractions(documents);
    }

    @Test
    void rejectsFilesWhoseContentDoesNotMatchTheExtension() {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "identity.pdf",
                "application/pdf",
                "not a PDF".getBytes(java.nio.charset.StandardCharsets.UTF_8));

        assertThrows(IllegalArgumentException.class,
                () -> service.uploader("driver@example.com", "CIN", file));

        verifyNoInteractions(documents);
    }

    @Test
    void storesDocumentWithValidPdfSignature() throws Exception {
        var response = service.uploader("driver@example.com", "CIN", validPdf());

        assertEquals("CIN", response.type());
        var saved = org.mockito.ArgumentCaptor.forClass(DocumentLivreur.class);
        verify(documents).save(saved.capture());
        assertTrue(Files.isRegularFile(Path.of(saved.getValue().getCheminFichier())));
    }

    private MockMultipartFile validPdf() {
        return new MockMultipartFile(
                "file",
                "identity.pdf",
                "application/pdf",
                "%PDF-1.7\nfake but signature-valid test data".getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }
}
