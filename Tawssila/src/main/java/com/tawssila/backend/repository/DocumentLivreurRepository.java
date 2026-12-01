package com.tawssila.backend.repository;

import com.tawssila.backend.entity.DocumentLivreur;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentLivreurRepository extends JpaRepository<DocumentLivreur, Long> {
    List<DocumentLivreur> findByLivreurIdOrderByUploadedAtDesc(Long livreurId);
}
