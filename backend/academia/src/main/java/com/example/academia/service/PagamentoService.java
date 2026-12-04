package com.example.academia.service;

import com.example.academia.dto.request.PagamentoRequestDTO;
import com.example.academia.dto.response.PagamentoResponseDTO;
import com.example.academia.exception.ResourceNotFoundException;
import com.example.academia.mapper.IPagamentoMapper;
import com.example.academia.model.entity.Contrato;
import com.example.academia.model.entity.Pagamento;
import com.example.academia.model.enums.Papel;
import com.example.academia.pattern.strategy.EstrategiaPagamentoResolver;
import com.example.academia.repository.IContratoRepository;
import com.example.academia.repository.IPagamentoRepository;
import com.example.academia.security.UsuarioAutenticado;
import com.example.academia.validator.PagamentoValidator;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PagamentoService {

    private final IPagamentoRepository pagamentoRepository;
    private final IContratoRepository contratoRepository;
    private final EstrategiaPagamentoResolver estrategiaResolver;
    private final PagamentoValidator pagamentoValidator;
    private final IPagamentoMapper pagamentoMapper;
    private final Clock clock;

    @Transactional
    public PagamentoResponseDTO registrar(PagamentoRequestDTO request, UsuarioAutenticado solicitante) {
        Contrato contrato = buscarContratoPermitido(request.getContratoId(), solicitante);

        LocalDate hoje = LocalDate.now(clock);
        pagamentoValidator.validarRegistro(contrato, hoje);

        BigDecimal valorFinal = estrategiaResolver
                .resolver(request.getFormaPagamento())
                .calcularValorFinal(contrato.getValorContratado());

        Pagamento pagamento = new Pagamento(contrato, valorFinal, hoje, request.getFormaPagamento());

        return pagamentoMapper.toResponse(pagamentoRepository.save(pagamento));
    }

    public List<PagamentoResponseDTO> listarPagamentos(UsuarioAutenticado solicitante) {
        List<Pagamento> pagamentos = solicitante.getPapel() == Papel.ALUNO
                ? pagamentoRepository.findAllByContratoAlunoId(solicitante.getId())
                : pagamentoRepository.findAll();

        return pagamentos.stream()
                .map(pagamentoMapper::toResponse)
                .toList();
    }

    public List<PagamentoResponseDTO> listarPorContrato(long contratoId, UsuarioAutenticado solicitante) {
        buscarContratoPermitido(contratoId, solicitante);

        return pagamentoRepository.findByContratoId(contratoId).stream()
                .map(pagamentoMapper::toResponse)
                .toList();
    }

    private Contrato buscarContratoPermitido(long contratoId, UsuarioAutenticado solicitante) {
        Contrato contrato = contratoRepository.findById(contratoId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Contrato não encontrado com o id: " + contratoId));

        if (solicitante.getPapel() == Papel.ALUNO
                && !contrato.getAluno().getId().equals(solicitante.getId())) {
            throw new AccessDeniedException("Aluno só pode acessar os pagamentos dos próprios contratos");
        }
        return contrato;
    }
}