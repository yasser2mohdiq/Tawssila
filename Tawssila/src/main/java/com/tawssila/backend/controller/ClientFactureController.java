package com.tawssila.backend.controller;

import com.tawssila.backend.dto.FactureResponse;
import com.tawssila.backend.service.FactureService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.List;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class ClientFactureController {

    private final FactureService factureService;

    @GetMapping("/api/client/factures")
    public List<FactureResponse> invoices(Authentication authentication) {
        return factureService.listForClient(authentication.getName());
    }

    @GetMapping("/api/client/factures/{id}/pdf")
    public ResponseEntity<byte[]> pdf(Authentication authentication, @PathVariable Long id) throws IOException {
        byte[] bytes = factureService.pdfForClient(authentication.getName(), id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename("tawssila-facture-" + id + ".pdf").build().toString())
                .body(bytes);
    }
}
