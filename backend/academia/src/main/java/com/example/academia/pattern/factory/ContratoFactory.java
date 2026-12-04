package com.example.academia.pattern.factory;

import com.example.academia.model.entity.Aluno;
import com.example.academia.model.entity.Contrato;
import com.example.academia.model.entity.Plano;

import java.time.LocalDate;

public abstract class ContratoFactory {

    public Contrato criar(Aluno aluno, Plano plano) {
        return new Contrato(aluno, plano, definirDataInicio());
    }

    // Cada fábrica define a implementação da data de início
    protected abstract LocalDate definirDataInicio();
}