package com.tawssila.backend.dto;

import com.tawssila.backend.enums.ModePaiement;
import com.tawssila.backend.enums.StatutPaiement;

import java.math.BigDecimal;
import java.time.Instant;

public record FactureResponse(
        Long id,
        String reference,
        Long commandeId,
        Instant issuedAt,
        BigDecimal montant,
        ModePaiement modePaiement,
        StatutPaiement statutPaiement
) {
}
