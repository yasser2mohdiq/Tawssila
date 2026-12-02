package com.tawssila.backend.service;

import com.tawssila.backend.dto.StatsResponse;
import com.tawssila.backend.entity.Livreur;
import com.tawssila.backend.entity.StatsLivreur;
import com.tawssila.backend.exception.ResourceNotFoundException;
import com.tawssila.backend.repository.LivreurRepository;
import com.tawssila.backend.repository.StatsLivreurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class StatsLivreurService {

    private final StatsLivreurRepository statsRepository;
    private final LivreurRepository livreurRepository;

    @Transactional
    public void incrementerLivraison(Livreur livreur) {
        stats(livreur).setTotalLivraisons(stats(livreur).getTotalLivraisons() + 1);
    }

    @Transactional
    public void incrementerEchec(Livreur livreur) {
        stats(livreur).setTotalEchecs(stats(livreur).getTotalEchecs() + 1);
    }

    @Transactional(readOnly = true)
    public StatsResponse statsDe(Long livreurId) {
        StatsLivreur s = statsRepository.findByLivreurId(livreurId)
                .orElseGet(() -> {
                    StatsLivreur n = new StatsLivreur();
                    n.setLivreur(livreurRepository.findById(livreurId)
                            .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable: " + livreurId)));
                    return n;
                });
        return toResponse(s);
    }

    @Transactional(readOnly = true)
    public StatsResponse mesStats(String livreurEmail) {
        Livreur livreur = livreurRepository.findByEmail(livreurEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Livreur introuvable"));
        return statsDe(livreur.getId());
    }

    private StatsLivreur stats(Livreur livreur) {
        return statsRepository.findByLivreurId(livreur.getId())
                .orElseGet(() -> {
                    StatsLivreur s = new StatsLivreur();
                    s.setLivreur(livreur);
                    return statsRepository.save(s);
                });
    }

    private StatsResponse toResponse(StatsLivreur s) {
        int total = s.getTotalLivraisons() + s.getTotalEchecs();
        double taux = total == 0 ? 0.0 : (double) s.getTotalLivraisons() / total * 100.0;
        return new StatsResponse(s.getTotalLivraisons(), s.getTotalEchecs(), Math.round(taux * 10.0) / 10.0);
    }
}
