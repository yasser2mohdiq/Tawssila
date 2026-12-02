package com.tawssila.backend.repository;

import com.tawssila.backend.entity.Tournee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TourneeRepository extends JpaRepository<Tournee, Long> {
    List<Tournee> findAllByOrderByDateDesc();
    Optional<Tournee> findByLivreurIdAndDate(Long livreurId, LocalDate date);
    List<Tournee> findByLivreurIdOrderByDateDesc(Long livreurId);
}
