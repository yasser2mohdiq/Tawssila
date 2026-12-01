package com.tawssila.backend.repository;

import com.tawssila.backend.entity.StatsLivreur;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StatsLivreurRepository extends JpaRepository<StatsLivreur, Long> {
    Optional<StatsLivreur> findByLivreurId(Long livreurId);
}
