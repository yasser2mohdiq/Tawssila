package com.tawssila.backend.enums;

import java.math.BigDecimal;

public enum NiveauDistance {
    MEME_VILLE("20.00"),
    PROCHE("30.00"),
    MOYEN("40.00"),
    LOINTAIN("60.00");

    private final BigDecimal tarifBase;

    NiveauDistance(String tarifBase) {
        this.tarifBase = new BigDecimal(tarifBase);
    }

    public BigDecimal getTarifBase() {
        return tarifBase;
    }
}
