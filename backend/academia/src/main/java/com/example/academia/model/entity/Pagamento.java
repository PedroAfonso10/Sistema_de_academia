package com.example.academia.model.entity;

import com.example.academia.exception.BusinessRuleException;
import com.example.academia.model.enums.FormaPagamento;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Objects;

@Entity
@Table(name = "pagamento")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Pagamento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "contrato_id", nullable = false)
    private Contrato contrato;

    @Column(name = "valor", nullable = false, precision = 10, scale = 2)
    private BigDecimal valor;

    @Column(name = "data_pagamento", nullable = false)
    private LocalDate dataPagamento;

    @Enumerated(EnumType.STRING)
    @Column(name = "forma_pagamento", nullable = false, length = 50)
    private FormaPagamento formaPagamento;

    public Pagamento(Contrato contrato, BigDecimal valor, LocalDate dataPagamento, FormaPagamento formaPagamento) {
        Objects.requireNonNull(contrato, "O contrato é obrigatório.");
        Objects.requireNonNull(dataPagamento, "A data de pagamento é obrigatória.");
        Objects.requireNonNull(formaPagamento, "A forma de pagamento é obrigatória.");
        validarContratoPagavel(contrato, dataPagamento);
        validarValor(valor);

        this.contrato = contrato;
        this.valor = valor;
        this.dataPagamento = dataPagamento;
        this.formaPagamento = formaPagamento;
    }

    private static void validarContratoPagavel(Contrato contrato, LocalDate dataPagamento) {
        if (!contrato.isAtivo()) {
            throw new BusinessRuleException("O pagamento exige um contrato ativo.");
        }
        if (contrato.estaVencido(dataPagamento)) {
            throw new BusinessRuleException("Não é possível pagar um contrato vencido.");
        }
    }

    private static void validarValor(BigDecimal valor) {
        if (valor == null || valor.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("O valor do pagamento deve ser maior que zero.");
        }
    }
}