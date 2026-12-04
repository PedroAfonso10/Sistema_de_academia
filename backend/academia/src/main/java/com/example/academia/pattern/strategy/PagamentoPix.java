package com.example.academia.pattern.strategy;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Component
public class PagamentoPix implements EstrategiaPagamento {

    private static final BigDecimal FATOR_DESCONTO = new BigDecimal("0.95");

    @Override
    public BigDecimal calcularValorFinal(BigDecimal valor) {
        return valor.multiply(FATOR_DESCONTO).setScale(2, RoundingMode.HALF_UP);
    }
}
