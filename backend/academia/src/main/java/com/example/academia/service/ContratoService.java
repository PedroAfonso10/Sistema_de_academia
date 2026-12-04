package com.example.academia.service;

import com.example.academia.dto.request.ContratoRequestDTO;
import com.example.academia.dto.response.ContratoResponseDTO;
import com.example.academia.exception.BusinessRuleException;
import com.example.academia.exception.ResourceNotFoundException;
import com.example.academia.mapper.IContratoMapper;
import com.example.academia.model.entity.Aluno;
import com.example.academia.model.entity.Contrato;
import com.example.academia.model.entity.Plano;
import com.example.academia.model.enums.Papel;
import com.example.academia.model.enums.StatusContrato;
import com.example.academia.model.enums.TipoInicioContrato;
import com.example.academia.pattern.factory.ContratoAgendadoFactory;
import com.example.academia.pattern.factory.ContratoFactory;
import com.example.academia.pattern.factory.ContratoImediatoFactory;
import com.example.academia.repository.IAlunoRepository;
import com.example.academia.repository.IContratoRepository;
import com.example.academia.repository.IPlanoRepository;
import com.example.academia.security.UsuarioAutenticado;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class ContratoService {

    private final IContratoRepository icontratoRepository;
    private final IAlunoRepository ialunoRepository;
    private final IPlanoRepository iplanoRepository;
    private final IContratoMapper icontratoMapper;
    private final Map<TipoInicioContrato, ContratoFactory> fabricas;
    private final Clock clock;

    public ContratoService(IContratoRepository icontratoRepository,
                           IAlunoRepository ialunoRepository,
                           IPlanoRepository iplanoRepository,
                           IContratoMapper icontratoMapper,
                           ContratoImediatoFactory imediatoFactory,
                           ContratoAgendadoFactory agendadoFactory,
                           Clock clock) {
        this.icontratoRepository = icontratoRepository;
        this.ialunoRepository = ialunoRepository;
        this.iplanoRepository = iplanoRepository;
        this.icontratoMapper = icontratoMapper;
        this.fabricas = Map.of(
                TipoInicioContrato.IMEDIATO, imediatoFactory,
                TipoInicioContrato.PROXIMO_MES, agendadoFactory);
        this.clock = clock;
    }

    @Transactional
    public ContratoResponseDTO assinar(ContratoRequestDTO contratoDTO, UsuarioAutenticado solicitante) {
        validarPermissaoParaAssinar(solicitante, contratoDTO.getAlunoId());

        Aluno aluno = buscarAluno(contratoDTO.getAlunoId());
        Plano plano = buscarPlano(contratoDTO.getPlanoId());

        validarAlunoAtivo(aluno);
        validarPlanoAtivo(plano);

        // Contratos vencidos ainda marcados como ATIVO bloqueariam a nova assinatura indevidamente
        encerrarContratosVencidosDoAluno(aluno.getId());
        validarAlunoSemContratoAtivo(aluno.getId());

        // O service desconhece a política de início: quem decide é a fábrica escolhida
        ContratoFactory fabrica = fabricas.get(contratoDTO.getTipoInicioContrato());
        Contrato contratoSalvo = icontratoRepository.save(fabrica.criar(aluno, plano));

        return icontratoMapper.toResponse(contratoSalvo);
    }

    // Pode encerrar contratos vencidos
    @Transactional
    public List<ContratoResponseDTO> listarContratos(UsuarioAutenticado solicitante) {
        List<Contrato> contratos = solicitante.getPapel() == Papel.ALUNO
                ? icontratoRepository.findAllByAlunoId(solicitante.getId())
                : icontratoRepository.findAll();
        contratos.forEach(this::encerrarSeVencido);

        return contratos.stream().map(icontratoMapper::toResponse).toList();
    }

    @Transactional
    public ContratoResponseDTO buscarPorId(long contratoId, UsuarioAutenticado solicitante) {
        Contrato contrato = buscarContratoPermitido(contratoId, solicitante);
        encerrarSeVencido(contrato);

        return icontratoMapper.toResponse(contrato);
    }

    @Transactional
    public void cancelar(long contratoId, UsuarioAutenticado solicitante) {
        Contrato contrato = buscarContratoPermitido(contratoId, solicitante);
        encerrarSeVencido(contrato);

        contrato.cancelar();
    }

    private Contrato buscarEntidadePorId(long contratoId) {
        return icontratoRepository.findById(contratoId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Contrato não encontrado com o id: " + contratoId));
    }

    private Aluno buscarAluno(Long alunoId) {
        return ialunoRepository.findById(alunoId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Aluno não encontrado com o id: " + alunoId));
    }

    private Plano buscarPlano(Long planoId) {
        return iplanoRepository.findById(planoId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Plano não encontrado com o id: " + planoId));
    }

    private Contrato buscarContratoPermitido(long contratoId, UsuarioAutenticado solicitante) {
        Contrato contrato = buscarEntidadePorId(contratoId);

        if (solicitante.getPapel() == Papel.ALUNO
                && !contrato.getAluno().getId().equals(solicitante.getId())) {
            throw new AccessDeniedException("Aluno só pode acessar os próprios contratos");
        }
        return contrato;
    }

    // Aluno só assina o próprio contrato; funcionário e admin assinam por qualquer aluno
    private void validarPermissaoParaAssinar(UsuarioAutenticado solicitante, Long alunoId) {
        if (solicitante.getPapel() == Papel.ALUNO && !solicitante.getId().equals(alunoId)) {
            throw new AccessDeniedException("Aluno só pode assinar o próprio contrato");
        }
    }

    private void validarAlunoAtivo(Aluno aluno) {
        if (!aluno.isAtivo()) {
            throw new BusinessRuleException("Não é possível assinar contrato para um aluno desativado");
        }
    }

    private void validarPlanoAtivo(Plano plano) {
        if (!plano.isAtivo()) {
            throw new BusinessRuleException("Não é possível assinar contrato com um plano desativado");
        }
    }

    private void validarAlunoSemContratoAtivo(Long alunoId) {
        if (icontratoRepository.existsContratoAtivoPorAluno(alunoId)) {
            throw new BusinessRuleException("Aluno já possui um contrato ativo");
        }
    }

    private void encerrarContratosVencidosDoAluno(Long alunoId) {
        icontratoRepository.findAllByAlunoIdAndStatusContrato(alunoId, StatusContrato.ATIVO)
                .forEach(this::encerrarSeVencido);
    }

    private void encerrarSeVencido(Contrato contrato) {
        contrato.encerrarSeVencido(LocalDate.now(clock));
    }
}