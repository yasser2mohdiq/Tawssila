package com.tawssila.backend.repository;

import com.tawssila.backend.entity.Avis;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AvisRepository extends JpaRepository<Avis, Long> {
    Optional<Avis> findByCommandeId(Long commandeId);
    List<Avis> findAllByOrderByCreatedAtDesc();
}
