package com.example.academia.pattern.factory;

import org.springframework.stereotype.Component;

import java.time.LocalDate;

// Contrato começa a valer no momento da assinatura
@Component
public class ContratoImediatoFactory extends ContratoFactory{

    @Override
    protected LocalDate definirDataInicio() {
        return LocalDate.now();
    }
}
