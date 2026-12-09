package com.tawssila.backend.repository;

import com.tawssila.backend.entity.Facture;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FactureRepository extends JpaRepository<Facture, Long> {
    Optional<Facture> findByCommandeId(Long commandeId);
    List<Facture> findByCommandeClientIdOrderByIssuedAtDesc(Long clientId);
}
