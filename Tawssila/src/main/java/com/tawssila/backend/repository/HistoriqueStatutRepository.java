package com.tawssila.backend.repository;

import com.tawssila.backend.entity.HistoriqueStatut;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HistoriqueStatutRepository extends JpaRepository<HistoriqueStatut, Long> {
    List<HistoriqueStatut> findByCommandeIdOrderByCreatedAtAsc(Long commandeId);
}
