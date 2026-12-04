package com.example.academia.pattern.factory;

import org.springframework.stereotype.Component;

import java.time.LocalDate;

// Contrato entra em vigência no primeiro dia do mês seguinte
@Component
public class ContratoAgendadoFactory extends ContratoFactory{

    @Override
    protected LocalDate definirDataInicio() {
        return LocalDate.now().plusMonths(1).withDayOfMonth(1);
    }
}
