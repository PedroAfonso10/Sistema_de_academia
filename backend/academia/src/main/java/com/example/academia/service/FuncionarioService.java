package com.example.academia.service;

import com.example.academia.dto.request.FuncionarioRequestDTO;
import com.example.academia.dto.request.PessoaAtualizarRequestDTO;
import com.example.academia.dto.response.FuncionarioResponseDTO;
import com.example.academia.exception.AccessDeniedException;
import com.example.academia.exception.ResourceNotFoundException;
import com.example.academia.mapper.IFuncionarioMapper;
import com.example.academia.model.entity.Funcionario;
import com.example.academia.model.enums.Papel;
import com.example.academia.model.enums.Perfil;
import com.example.academia.repository.IFuncionarioRepository;
import com.example.academia.security.UsuarioAutenticado;
import com.example.academia.validator.PessoaValidator;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
@RequiredArgsConstructor
public class FuncionarioService {

    private final IFuncionarioRepository iFuncionarioRepository;
    private final IFuncionarioMapper iFuncionarioMapper;
    private final AutenticacaoService autenticacaoService;
    private final PessoaValidator pessoaValidator;

    @PreAuthorize("hasRole('ADMIN')")
    public FuncionarioResponseDTO cadastrar(FuncionarioRequestDTO funcionarioDTO){
        Funcionario funcionario = iFuncionarioMapper.toEntity(funcionarioDTO);

        validarDados(funcionarioDTO);

        Funcionario funcionarioSalvo = iFuncionarioRepository.save(funcionario);
        autenticacaoService.criarContaInicial(funcionarioSalvo, funcionarioDTO.getSenha());
        return iFuncionarioMapper.toResponse(funcionarioSalvo);
    }

    // Apenas ativos. Com perfil nulo, lista todos os ativos.
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public List<FuncionarioResponseDTO> listarFuncionarios(Perfil perfil) {
        List<Funcionario> funcionarios = (perfil == null)
                ? iFuncionarioRepository.findByAtivoTrue()
                : iFuncionarioRepository.findByPerfilAndAtivoTrue(perfil);
        return iFuncionarioMapper.toResponseAll(funcionarios);
    }

    // Inclui inativos. Com perfil nulo, lista todos
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public List<FuncionarioResponseDTO> listarTodosFuncionarios(Perfil perfil) {
        List<Funcionario> funcionarios = (perfil == null)
                ? iFuncionarioRepository.findAll()
                : iFuncionarioRepository.findByPerfil(perfil);
        return iFuncionarioMapper.toResponseAll(funcionarios);
    }

    // Campos ausentes ou em branco mantêm o valor atual.
    @PreAuthorize("hasRole('FUNCIONARIO')")
    public FuncionarioResponseDTO atualizar(UsuarioAutenticado solicitante, Long funcionarioId,
                                            PessoaAtualizarRequestDTO dto) {
        validarAcessoAoFuncionario(solicitante, funcionarioId);
        Funcionario funcionario = buscarEntidade(funcionarioId);

        String nome = (dto.getNome() != null && !dto.getNome().isBlank())
                ? dto.getNome().trim()
                : funcionario.getNome();
        String email = (dto.getEmail() != null && !dto.getEmail().isBlank())
                ? dto.getEmail().trim().toLowerCase()
                : funcionario.getEmail();
        LocalDate dataNascimento = dto.getDataNascimento() != null
                ? dto.getDataNascimento()
                : funcionario.getDataNascimento();

        pessoaValidator.validarEmailDisponivel(email, funcionario.getEmail());

        funcionario.atualizarDados(nome, email, dataNascimento);
        return iFuncionarioMapper.toResponse(funcionario);
    }

    @PreAuthorize("hasRole('FUNCIONARIO')")
    @Transactional(readOnly = true)
    public FuncionarioResponseDTO buscarPorId(UsuarioAutenticado solicitante, Long funcionarioId) {
        validarAcessoAoFuncionario(solicitante, funcionarioId);
        return iFuncionarioMapper.toResponse(buscarEntidade(funcionarioId));
    }

    /* Reativa o Funcionário */
    @PreAuthorize("hasRole('ADMIN')")
    public void ativar(Long funcionarioId) {
        Funcionario funcionario = buscarEntidade(funcionarioId);
        funcionario.ativar();
    }

    // Desativação lógica
    @PreAuthorize("hasRole('ADMIN')")
    public void desativar(Long funcionarioId) {
        Funcionario funcionario = buscarEntidade(funcionarioId);
        funcionario.desativar();
    }

    private void validarAcessoAoFuncionario(UsuarioAutenticado solicitante, Long funcionarioId) {
        if (solicitante.getPapel() != Papel.ADMIN && !solicitante.getId().equals(funcionarioId)) {
            throw new AccessDeniedException("Você só pode acessar os seus próprios dados.");
        }
    }

    private Funcionario buscarEntidade(Long funcionarioId) {
        return iFuncionarioRepository.findById(funcionarioId)
                .orElseThrow(() -> new ResourceNotFoundException("Funcionário não encontrado."));
    }

    private void validarDados(FuncionarioRequestDTO funcionario){
        pessoaValidator.validarCpf(funcionario.getCpf());
        pessoaValidator.validarCpfDisponivel(funcionario.getCpf());
        pessoaValidator.validarEmailDisponivel(funcionario.getEmail(), null);
    }
}
