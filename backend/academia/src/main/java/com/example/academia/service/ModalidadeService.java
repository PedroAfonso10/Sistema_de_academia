package com.example.academia.service;

import com.example.academia.dto.request.ModalidadeRequestDTO;
import com.example.academia.dto.request.ModalidadeAtualizarRequestDTO;
import com.example.academia.dto.response.ModalidadeResponseDTO;
import com.example.academia.exception.BusinessRuleException;
import com.example.academia.exception.ResourceNotFoundException;
import com.example.academia.mapper.IModalidadeMapper;
import com.example.academia.model.entity.Modalidade;
import com.example.academia.repository.IModalidadeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ModalidadeService {

    private final IModalidadeRepository imodalidadeRepository;
    private final IModalidadeMapper imodalidadeMapper;

    @Transactional
    public ModalidadeResponseDTO cadastrar(ModalidadeRequestDTO modalidadeDTO) {
        normalizarDados(modalidadeDTO);
        validarNomeDisponivelParaCadastro(modalidadeDTO.getNome());

        Modalidade modalidade = imodalidadeMapper.toEntity(modalidadeDTO);
        Modalidade modalidadeSalva = imodalidadeRepository.save(modalidade);

        return imodalidadeMapper.toResponse(modalidadeSalva);
    }

    public List<ModalidadeResponseDTO> listarModalidades() {
        return imodalidadeMapper.toResponseList(imodalidadeRepository.findAll());
    }

    public ModalidadeResponseDTO buscarPorId(long modalidadeId) {
        return imodalidadeMapper.toResponse(buscarEntidadePorId(modalidadeId));
    }

    @Transactional
    public ModalidadeResponseDTO atualizar(long modalidadeId, ModalidadeAtualizarRequestDTO requestDTO) {
        Modalidade modalidade = buscarEntidadePorId(modalidadeId);
        validarModalidadeAtiva(modalidade);
        validarPeloMenosUmCampoInformado(requestDTO);

        String nome = definirNome(modalidade, requestDTO.getNome(), modalidadeId);
        String descricao = definirDescricao(modalidade, requestDTO.getDescricao());

        modalidade.atualizar(nome, descricao);

        return imodalidadeMapper.toResponse(modalidade);
    }

    @Transactional
    public void ativar(long modalidadeId) {
        Modalidade modalidade = buscarEntidadePorId(modalidadeId);

        if (modalidade.isAtivo()) {
            throw new BusinessRuleException("Modalidade já está ativa");
        }
        // ativar() da entidade
        modalidade.ativar();
    }

    @Transactional
    public void desativar(long modalidadeId) {
        Modalidade modalidade = buscarEntidadePorId(modalidadeId);

        if (!modalidade.isAtivo()) {
            throw new BusinessRuleException("Modalidade já está desativada");
        }
        // desativar() da entidade
        modalidade.desativar();
    }

    private Modalidade buscarEntidadePorId(long modalidadeId) {
        return imodalidadeRepository.findById(modalidadeId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Modalidade não encontrada com o id: " + modalidadeId));
    }

    private void normalizarDados(ModalidadeRequestDTO modalidadeDTO) {
        modalidadeDTO.setNome(normalizarEspacos(modalidadeDTO.getNome()));
        modalidadeDTO.setDescricao(modalidadeDTO.getDescricao().trim());
    }

    private String normalizarEspacos(String texto) {
        return Pattern.compile("\\s+").matcher(texto.trim()).replaceAll(" ");
    }

    private void validarNomeDisponivelParaCadastro(String nome) {
        if (imodalidadeRepository.existsByNomeIgnoreCase(nome)) {
            throw new BusinessRuleException("Já existe uma modalidade com o nome: " + nome);
        }
    }

    private void validarNomeDisponivelParaAtualizacao(String nome, long modalidadeId) {
        if (imodalidadeRepository.existsByNomeIgnoreCaseAndIdNot(nome, modalidadeId)) {
            throw new BusinessRuleException("Já existe uma modalidade com o nome: " + nome);
        }
    }

    private void validarModalidadeAtiva(Modalidade modalidade) {
        if (!modalidade.isAtivo()) {
            throw new BusinessRuleException(
                    "Não é possível atualizar uma modalidade desativada. Ative-a primeiro");
        }
    }

    private void validarPeloMenosUmCampoInformado(ModalidadeAtualizarRequestDTO requestDTO) {
        if (requestDTO.getNome() == null && requestDTO.getDescricao() == null) {
            throw new BusinessRuleException("Informe ao menos um campo para atualização");
        }
    }

    private String definirNome(Modalidade modalidade, String nomeInformado, long modalidadeId) {
        if (nomeInformado == null) {
            return modalidade.getNome();
        }

        String nome = normalizarEspacos(nomeInformado);
        validarNomeDisponivelParaAtualizacao(nome, modalidadeId);
        return nome;
    }

    private String definirDescricao(Modalidade modalidade, String descricaoInformada) {
        return descricaoInformada == null
                ? modalidade.getDescricao()
                : descricaoInformada.trim();
    }
}