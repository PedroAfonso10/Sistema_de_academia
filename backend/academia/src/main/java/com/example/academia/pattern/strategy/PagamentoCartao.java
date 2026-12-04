package com.example.academia.pattern.strategy;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Component
public class PagamentoCartao implements EstrategiaPagamento {

    private static final BigDecimal FATOR_ACRESCIMO = new BigDecimal("1.025");

    @Override
    public BigDecimal calcularValorFinal(BigDecimal valor) {
        return valor.multiply(FATOR_ACRESCIMO).setScale(2, RoundingMode.HALF_UP);
    }
}
