package com.tawssila.backend.service;

import com.tawssila.backend.dto.AdresseRequest;
import com.tawssila.backend.dto.AdresseResponse;
import com.tawssila.backend.entity.Adresse;
import com.tawssila.backend.entity.Client;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.AdresseRepository;
import com.tawssila.backend.repository.ClientRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AdresseService {

    private final AdresseRepository adresseRepository;
    private final ClientRepository clientRepository;

    @Transactional(readOnly = true)
    public List<AdresseResponse> mesAdresses(String clientEmail) {
        Client client = findClient(clientEmail);
        return adresseRepository.findByClientIdOrderById(client.getId()).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AdresseResponse creer(String clientEmail, AdresseRequest request) {
        Client client = findClient(clientEmail);
        Adresse adresse = new Adresse();
        adresse.setClient(client);
        appliquer(adresse, request);
        if (request.principale()) {
            unsetPrincipale(client.getId());
        }
        return toResponse(adresseRepository.save(adresse));
    }

    @Transactional
    public AdresseResponse modifier(String clientEmail, Long id, AdresseRequest request) {
        Client client = findClient(clientEmail);
        Adresse adresse = adresseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Adresse introuvable: " + id));
        if (!adresse.getClient().getId().equals(client.getId())) {
            throw new ResourceNotFoundException("Adresse introuvable");
        }
        appliquer(adresse, request);
        if (request.principale()) {
            unsetPrincipale(client.getId());
        }
        return toResponse(adresseRepository.save(adresse));
    }

    @Transactional
    public void supprimer(String clientEmail, Long id) {
        Client client = findClient(clientEmail);
        Adresse adresse = adresseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Adresse introuvable: " + id));
        if (!adresse.getClient().getId().equals(client.getId())) {
            throw new ResourceNotFoundException("Adresse introuvable");
        }
        adresseRepository.delete(adresse);
    }

    private void appliquer(Adresse adresse, AdresseRequest request) {
        adresse.setLibelle(request.libelle());
        adresse.setRue(request.rue().trim());
        adresse.setVille(request.ville().trim());
        adresse.setCodePostal(request.codePostal());
        adresse.setPrincipale(request.principale());
    }

    private void unsetPrincipale(Long clientId) {
        adresseRepository.findByClientIdAndPrincipaleTrue(clientId).forEach(a -> {
            a.setPrincipale(false);
            adresseRepository.save(a);
        });
    }

    private Client findClient(String email) {
        return clientRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Client introuvable"));
    }

    private AdresseResponse toResponse(Adresse a) {
        return new AdresseResponse(a.getId(), a.getLibelle(), a.getRue(), a.getVille(), a.getCodePostal(), a.isPrincipale());
    }
}
