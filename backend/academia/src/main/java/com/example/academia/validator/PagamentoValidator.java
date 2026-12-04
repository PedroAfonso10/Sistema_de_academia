package com.example.academia.validator;

import com.example.academia.exception.BusinessRuleException;
import com.example.academia.model.entity.Contrato;
import com.example.academia.repository.IPagamentoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.YearMonth;

@Component
@RequiredArgsConstructor
public class PagamentoValidator {

    private final IPagamentoRepository ipagamentoRepository;

    public void validarRegistro(Contrato contrato, LocalDate dataPagamento) {
        validarContratoAtivo(contrato);
        validarContratoNaoVencido(contrato, dataPagamento);
        validarMensalidadePendente(contrato, YearMonth.from(dataPagamento));
    }

    public boolean mensalidadePaga(Long contratoId, YearMonth competencia) {
        return ipagamentoRepository.existsByContratoIdAndDataPagamentoBetween(
                contratoId, competencia.atDay(1), competencia.atEndOfMonth());
    }

    private void validarContratoAtivo(Contrato contrato) {
        if (!contrato.isAtivo()) {
            throw new BusinessRuleException(
                    "Não é possível registrar pagamento: o contrato está " + contrato.getStatusContrato() + ".");
        }
    }

    private void validarContratoNaoVencido(Contrato contrato, LocalDate dataPagamento) {
        if (contrato.estaVencido(dataPagamento)) {
            throw new BusinessRuleException(
                    "Não é possível registrar pagamento: o contrato venceu em " + contrato.getDataFim() + ".");
        }
    }

    private void validarMensalidadePendente(Contrato contrato, YearMonth competencia) {
        if (mensalidadePaga(contrato.getId(), competencia)) {
            throw new BusinessRuleException(
                    "A mensalidade de " + competencia + " já foi paga para este contrato.");
        }
    }
}