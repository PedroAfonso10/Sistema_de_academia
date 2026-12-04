package com.example.academia.pattern.strategy;

import com.example.academia.model.enums.FormaPagamento;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class EstrategiaPagamentoResolver {

    private final PagamentoPix pagamentoPix;
    private final PagamentoCartao pagamentoCartao;
    private final PagamentoPadrao pagamentoPadrao;

    public EstrategiaPagamento resolver(FormaPagamento formaPagamento) {
        return switch (formaPagamento) {
            case PIX -> pagamentoPix;
            case CARTAO -> pagamentoCartao;
            case BOLETO, DINHEIRO -> pagamentoPadrao;
        };
    }
}