package com.tawssila.backend.repository;

import com.tawssila.backend.entity.Adresse;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AdresseRepository extends JpaRepository<Adresse, Long> {
    List<Adresse> findByClientIdOrderById(Long clientId);
    List<Adresse> findByClientIdAndPrincipaleTrue(Long clientId);
}
