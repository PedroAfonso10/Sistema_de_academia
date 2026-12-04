package com.example.academia.pattern.strategy;

import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Component
public class PagamentoPadrao implements EstrategiaPagamento {

    @Override
    public BigDecimal calcularValorFinal(BigDecimal valor) {
        return valor.setScale(2, RoundingMode.HALF_UP);
    }
}
