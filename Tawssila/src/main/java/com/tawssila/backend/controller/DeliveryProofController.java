package com.tawssila.backend.controller;

import com.tawssila.backend.dto.DeliveryProofResponse;
import com.tawssila.backend.service.DeliveryProofService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

@RestController
@SecurityRequirement(name = "bearerAuth")
@RequiredArgsConstructor
public class DeliveryProofController {

    private final DeliveryProofService proofService;

    @PostMapping(value = "/api/livreur/commandes/{id}/preuve", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public DeliveryProofResponse upload(Authentication authentication, @PathVariable Long id,
                                        @RequestParam("signature") MultipartFile signature,
                                        @RequestParam("photo") MultipartFile photo) throws IOException {
        return proofService.upload(authentication.getName(), id, signature, photo);
    }

    @GetMapping("/api/client/commandes/{id}/preuve")
    public DeliveryProofResponse clientProof(Authentication authentication, @PathVariable Long id) {
        return proofService.getForClient(authentication.getName(), id);
    }

    @GetMapping("/api/dispatcher/commandes/{id}/preuve")
    public DeliveryProofResponse dispatcherProof(@PathVariable Long id) {
        return proofService.getForDispatcher(id);
    }

    @GetMapping("/api/client/commandes/{id}/preuve/{kind}")
    public ResponseEntity<Resource> clientFile(Authentication authentication, @PathVariable Long id,
                                               @PathVariable String kind) {
        return file(proofService.resourceForClient(authentication.getName(), id, kind));
    }

    @GetMapping("/api/dispatcher/commandes/{id}/preuve/{kind}")
    public ResponseEntity<Resource> dispatcherFile(@PathVariable Long id, @PathVariable String kind) {
        return file(proofService.resourceForDispatcher(id, kind));
    }

    private ResponseEntity<Resource> file(DeliveryProofService.ProofResource proof) {
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(proof.contentType()))
                .cacheControl(CacheControl.maxAge(0, TimeUnit.SECONDS).cachePrivate())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .body(proof.resource());
    }
}
