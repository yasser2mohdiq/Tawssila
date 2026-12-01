package com.tawssila.backend.repository;

import com.tawssila.backend.entity.Incident;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IncidentRepository extends JpaRepository<Incident, Long> {
    List<Incident> findAllByOrderByCreatedAtDesc();
    List<Incident> findByReprogrammeLeIsNullOrderByCreatedAtDesc();
}
