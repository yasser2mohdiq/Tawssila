package com.tawssila.backend.repository;

import com.tawssila.backend.entity.Utilisateur;
import com.tawssila.backend.enums.RoleNom;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Long> {
    Optional<Utilisateur> findByEmail(String email);
    boolean existsByEmail(String email);
    List<Utilisateur> findByRoleNomIn(Collection<RoleNom> roles);
}
