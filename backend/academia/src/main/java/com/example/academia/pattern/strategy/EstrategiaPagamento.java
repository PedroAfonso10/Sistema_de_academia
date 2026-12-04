package com.example.academia.pattern.strategy;

import java.math.BigDecimal;

public interface EstrategiaPagamento {
    BigDecimal calcularValorFinal(BigDecimal valor);
}
