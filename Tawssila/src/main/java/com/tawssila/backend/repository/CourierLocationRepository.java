package com.tawssila.backend.repository;

import com.tawssila.backend.entity.CourierLocation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CourierLocationRepository extends JpaRepository<CourierLocation, Long> {
    Optional<CourierLocation> findByLivreurId(Long livreurId);
}
