package com.tawssila.backend.repository;

import com.tawssila.backend.entity.DeliveryProof;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DeliveryProofRepository extends JpaRepository<DeliveryProof, Long> {
    Optional<DeliveryProof> findByCommandeId(Long commandeId);
    boolean existsByCommandeId(Long commandeId);
}
