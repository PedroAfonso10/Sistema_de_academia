package com.example.academia.service;

import com.example.academia.dto.request.AlunoRequestDTO;
import com.example.academia.dto.request.PessoaAtualizarRequestDTO;
import com.example.academia.dto.request.AlunoAutoCadastroRequestDTO;
import com.example.academia.dto.response.AlunoResponseDTO;
import com.example.academia.exception.AccessDeniedException;
import com.example.academia.exception.ResourceNotFoundException;
import com.example.academia.mapper.IAlunoMapper;
import com.example.academia.model.entity.Aluno;
import com.example.academia.model.enums.Papel;
import com.example.academia.repository.IAlunoRepository;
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
public class AlunoService {

    private final IAlunoRepository iAlunoRepository;
    private final IAlunoMapper iAlunoMapper;
    private final AutenticacaoService autenticacaoService;
    private final PessoaValidator pessoaValidator;

    public AlunoResponseDTO autoCadastrar(AlunoAutoCadastroRequestDTO alunoRequest) {
        Aluno aluno = iAlunoMapper.toEntity(alunoRequest);

        validarDados(alunoRequest);

        aluno.gerarMatricula(iAlunoRepository.count() + 1);

        Aluno alunoSalvo = iAlunoRepository.save(aluno);
        autenticacaoService.criarContaInicial(alunoSalvo, alunoRequest.getSenha());

        return iAlunoMapper.toResponse(alunoSalvo);
    }

    @PreAuthorize("hasRole('FUNCIONARIO')")
    public AlunoResponseDTO cadastrar(AlunoRequestDTO alunoRequest){
        Aluno aluno = iAlunoMapper.toEntity(alunoRequest);

        validarDados(alunoRequest);

        aluno.gerarMatricula(iAlunoRepository.count() + 1);

        Aluno alunoSalvo = iAlunoRepository.save(aluno);
        return iAlunoMapper.toResponse(alunoSalvo);
    }

    // Aluno só consulta os próprios dados; funcionário e admin, qualquer aluno.
    @Transactional(readOnly = true)
    public AlunoResponseDTO buscarPorId(UsuarioAutenticado solicitante, Long alunoId) {
        validarAcessoAoAluno(solicitante, alunoId);
        return iAlunoMapper.toResponse(buscarEntidade(alunoId));
    }

    // Lista só alunos ativos. Restrito a funcionário e admin
    @PreAuthorize("hasRole('FUNCIONARIO')")
    @Transactional(readOnly = true)
    public List<AlunoResponseDTO> listarAlunos() {
        return iAlunoMapper.toResponseAll(iAlunoRepository.findByAtivoTrue());
    }

    // Lista todos os alunos, incluindo inativos. Restrito a admin.
    @PreAuthorize("hasRole('ADMIN')")
    @Transactional(readOnly = true)
    public List<AlunoResponseDTO> listarTodosAlunos() {
        return iAlunoMapper.toResponseAll(iAlunoRepository.findAll());
    }

    // Altera nome, e-mail e data de nascimento. O CPF não é alterável.
    public AlunoResponseDTO atualizar(UsuarioAutenticado solicitante, Long alunoId, PessoaAtualizarRequestDTO dto) {
        validarAcessoAoAluno(solicitante, alunoId);
        Aluno aluno = buscarEntidade(alunoId);

        // Campos ausentes ou em branco mantêm o valor atua
        String nome = (dto.getNome() != null && !dto.getNome().isBlank())
                ? dto.getNome().trim()
                : aluno.getNome();
        String email = (dto.getEmail() != null && !dto.getEmail().isBlank())
                ? dto.getEmail().trim().toLowerCase()
                : aluno.getEmail();
        LocalDate dataNascimento = dto.getDataNascimento() != null ? dto.getDataNascimento() : aluno.getDataNascimento();
        pessoaValidator.validarEmailDisponivel(email, aluno.getEmail());

        aluno.atualizarDados(nome, email, dataNascimento);

        return iAlunoMapper.toResponse(aluno);
    }

    /* Reativa o aluno. Somente funcionário ou admin. */
    @PreAuthorize("hasRole('FUNCIONARIO')")
    public void ativar(Long alunoId) {
        Aluno aluno = buscarEntidade(alunoId);
        aluno.ativar();
    }

    // Desativação lógica, somente funcionário ou admin.
    @PreAuthorize("hasRole('FUNCIONARIO')")
    public void desativar(Long alunoId) {
        Aluno aluno = buscarEntidade(alunoId);
        aluno.desativar();
    }

    private void validarAcessoAoAluno(UsuarioAutenticado solicitante, Long alunoId) {
        if (solicitante.getPapel() == Papel.ALUNO && !solicitante.getId().equals(alunoId)) {
            throw new AccessDeniedException("Você só pode acessar os seus próprios dados.");
        }
    }

    private Aluno buscarEntidade(Long alunoId) {
        return iAlunoRepository.findById(alunoId)
                .orElseThrow(() -> new ResourceNotFoundException("Aluno não encontrado."));
    }

    private void validarDados(AlunoRequestDTO aluno){
        pessoaValidator.validarCpf(aluno.getCpf());
        pessoaValidator.validarCpfDisponivel(aluno.getCpf());
        pessoaValidator.validarEmailDisponivel(aluno.getEmail(), null);
    }

}
