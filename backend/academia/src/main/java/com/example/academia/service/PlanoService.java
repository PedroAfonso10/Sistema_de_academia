package com.example.academia.service;

import com.example.academia.dto.request.PlanoRequestDTO;
import com.example.academia.dto.request.PlanoAtualizarRequestDTO;
import com.example.academia.dto.response.PlanoResponseDTO;
import com.example.academia.exception.BusinessRuleException;
import com.example.academia.exception.ResourceNotFoundException;
import com.example.academia.mapper.IPlanoMapper;
import com.example.academia.model.entity.Modalidade;
import com.example.academia.model.entity.Plano;
import com.example.academia.model.entity.PlanoModalidade;
import com.example.academia.repository.IContratoRepository;
import com.example.academia.repository.IModalidadeRepository;
import com.example.academia.repository.IPlanoModalidadeRepository;
import com.example.academia.repository.IPlanoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PlanoService {

    private final IPlanoRepository iplanoRepository;
    private final IPlanoModalidadeRepository iplanoModalidadeRepository;
    private final IModalidadeRepository imodalidadeRepository;
    private final IPlanoMapper iplanoMapper;
    private final IContratoRepository icontratoRepository;

    @Transactional
    public PlanoResponseDTO cadastrar(PlanoRequestDTO planoDTO) {
        planoDTO.setNome(normalizarEspacos(planoDTO.getNome()));
        validarNomeDisponivelParaCadastro(planoDTO.getNome());

        Set<Modalidade> modalidades = buscarModalidadesExistentes(planoDTO.getModalidadeIds());
        validarModalidadesAtivas(modalidades);

        Plano planoSalvo = iplanoRepository.save(iplanoMapper.toEntity(planoDTO));
        vincularModalidades(planoSalvo, modalidades);

        return iplanoMapper.toResponse(planoSalvo, List.copyOf(modalidades));
    }

    public List<PlanoResponseDTO> listarPlanos() {
        List<Plano> planos = iplanoRepository.findAll();
        if (planos.isEmpty()) {
            return List.of();
        }

        List<Long> planoIds = planos.stream().map(Plano::getId).toList();
        Map<Long, List<Modalidade>> modalidadesPorPlano = iplanoModalidadeRepository
                .findAllByPlanoIdIn(planoIds).stream()
                .collect(Collectors.groupingBy(
                        vinculo -> vinculo.getPlano().getId(),
                        Collectors.mapping(PlanoModalidade::getModalidade, Collectors.toList())));

        return planos.stream()
                .map(plano -> iplanoMapper.toResponse(
                        plano, modalidadesPorPlano.getOrDefault(plano.getId(), List.of())))
                .toList();
    }

    public PlanoResponseDTO buscarPorId(long planoId) {
        Plano plano = buscarEntidadePorId(planoId);
        return iplanoMapper.toResponse(plano, buscarModalidadesDoPlano(planoId));
    }

    @Transactional
    public PlanoResponseDTO atualizar(long planoId, PlanoAtualizarRequestDTO requestDTO) {
        Plano plano = buscarEntidadePorId(planoId);
        validarPlanoAtivo(plano);
        validarPeloMenosUmCampoInformado(requestDTO);

        String nome = definirNome(plano, requestDTO.getNome(), planoId);
        BigDecimal valorMensal = definirValor(plano, requestDTO.getValorMensal());
        Integer duracaoMeses = definirDuracao(plano, requestDTO.getDuracaoMeses());

        plano.atualizar(nome, valorMensal, duracaoMeses);

        if (requestDTO.getModalidadeIds() != null) {
            sincronizarModalidades(plano, requestDTO.getModalidadeIds());
        }

        return iplanoMapper.toResponse(plano, buscarModalidadesDoPlano(planoId));
    }

    @Transactional
    public void ativar(long planoId) {
        Plano plano = buscarEntidadePorId(planoId);

        if (plano.isAtivo()) {
            throw new BusinessRuleException("Plano já está ativo");
        }

        plano.ativar();
    }

    @Transactional
    public void desativar(long planoId) {
        Plano plano = buscarEntidadePorId(planoId);

        if (!plano.isAtivo()) {
            throw new BusinessRuleException("Plano já está desativado");
        }

        validarSemContratosAtivos(planoId);

        plano.desativar();
    }

    private Plano buscarEntidadePorId(long planoId) {
        return iplanoRepository.findById(planoId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Plano não encontrado com o id: " + planoId));
    }

    private List<Modalidade> buscarModalidadesDoPlano(long planoId) {
        return iplanoModalidadeRepository.findAllByPlanoId(planoId).stream()
                .map(PlanoModalidade::getModalidade)
                .toList();
    }

    private Set<Modalidade> buscarModalidadesExistentes(Set<Long> modalidadeIds) {
        List<Modalidade> encontradas = imodalidadeRepository.findAllById(modalidadeIds);

        // Determina os IDs solicitados que não foram localizados no banco
        Set<Long> idsFaltantes = new HashSet<>(modalidadeIds);
        encontradas.forEach(modalidade -> idsFaltantes.remove(modalidade.getId()));

        if (!idsFaltantes.isEmpty()) {
            throw new ResourceNotFoundException(
                    "Modalidade(s) não encontrada(s) com o(s) id(s): " + idsFaltantes);
        }

        return new HashSet<>(encontradas);
    }

    private void validarModalidadesAtivas(Set<Modalidade> modalidades) {
        List<String> inativas = modalidades.stream()
                .filter(modalidade -> !modalidade.isAtivo())
                .map(Modalidade::getNome)
                .toList();

        if (!inativas.isEmpty()) {
            throw new BusinessRuleException(
                    "Não é possível usar modalidade(s) desativada(s): " + String.join(", ", inativas));
        }
    }

    // Cria e persiste os vínculos entre o plano e as modalidades informadas
    private void vincularModalidades(Plano plano, Set<Modalidade> modalidades) {
        List<PlanoModalidade> vinculos = modalidades.stream()
                .map(modalidade -> PlanoModalidade.vincular(plano, modalidade))
                .toList();

        iplanoModalidadeRepository.saveAll(vinculos);
    }

    /*
      Atualiza as modalidades do plano, removendo os vínculos que deixaram de existir
      e criando apenas os novos, sem alterar os já existentes.
     */
    private void sincronizarModalidades(Plano plano, Set<Long> novosIds) {
        Set<Modalidade> novas = buscarModalidadesExistentes(novosIds);
        List<PlanoModalidade> vinculosAtuais = iplanoModalidadeRepository.findAllByPlanoId(plano.getId());

        Set<Long> idsAtuais = vinculosAtuais.stream()
                .map(vinculo -> vinculo.getModalidade().getId())
                .collect(Collectors.toSet());

        List<PlanoModalidade> vinculosParaRemover = vinculosAtuais.stream()
                .filter(vinculo -> !novosIds.contains(vinculo.getModalidade().getId()))
                .toList();

        Set<Modalidade> modalidadesParaAdicionar = novas.stream()
                .filter(modalidade -> !idsAtuais.contains(modalidade.getId()))
                .collect(Collectors.toSet());

        validarModalidadesAtivas(modalidadesParaAdicionar);

        iplanoModalidadeRepository.deleteAll(vinculosParaRemover);
        vincularModalidades(plano, modalidadesParaAdicionar);
    }

    private String normalizarEspacos(String texto) {
        return Pattern.compile("\\s+").matcher(texto.trim()).replaceAll(" ");
    }

    private void validarNomeDisponivelParaCadastro(String nome) {
        if (iplanoRepository.existsByNomeIgnoreCase(nome)) {
            throw new BusinessRuleException("Já existe um plano com o nome: " + nome);
        }
    }

    private void validarNomeDisponivelParaAtualizacao(String nome, long planoId) {
        if (iplanoRepository.existsByNomeIgnoreCaseAndIdNot(nome, planoId)) {
            throw new BusinessRuleException("Já existe um plano com o nome: " + nome);
        }
    }

    private void validarPlanoAtivo(Plano plano) {
        if (!plano.isAtivo()) {
            throw new BusinessRuleException(
                    "Não é possível atualizar um plano desativado. Ative-o primeiro");
        }
    }

    private void validarSemContratosAtivos(long planoId) {
        if (icontratoRepository.existsContratoAtivoPorPlano(planoId)) {
            throw new BusinessRuleException("Não é possível desativar um plano com contratos ativos");
        }
    }

    private void validarPeloMenosUmCampoInformado(PlanoAtualizarRequestDTO requestDTO) {
        boolean nenhumCampoInformado = requestDTO.getNome() == null
                && requestDTO.getValorMensal() == null
                && requestDTO.getDuracaoMeses() == null
                && requestDTO.getModalidadeIds() == null;

        if (nenhumCampoInformado) {
            throw new BusinessRuleException("Informe ao menos um campo para atualização");
        }
    }

    private String definirNome(Plano plano, String nomeInformado, long planoId) {
        if (nomeInformado == null) {
            return plano.getNome();
        }

        String nome = normalizarEspacos(nomeInformado);
        validarNomeDisponivelParaAtualizacao(nome, planoId);
        return nome;
    }

    private BigDecimal definirValor(Plano plano, BigDecimal valorInformado) {
        return valorInformado == null ? plano.getValorMensal() : valorInformado;
    }

    private Integer definirDuracao(Plano plano, Integer duracaoInformada) {
        return duracaoInformada == null ? plano.getDuracaoMeses() : duracaoInformada;
    }
}