package com.example.academia.validator;

import com.example.academia.exception.InvalidDataException;
import com.example.academia.exception.ResourceAlreadyExistsException;
import com.example.academia.repository.IPessoaRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class PessoaValidator {

    private static final int TAMANHO_CPF = 11;

    private final IPessoaRepository iPessoaRepository;

    public void validarCpf(String cpf) {
        if (cpf == null || cpf.length() != TAMANHO_CPF) {
            throw new InvalidDataException("CPF deve conter 11 dígitos.");
        }
    }

    public void validarCpfDisponivel(String cpf) {
        if (iPessoaRepository.existsByCpf(cpf)) {
            throw new ResourceAlreadyExistsException("CPF já cadastrado.");
        }
    }

    // Só consulta o banco se o e-mail mudou
    public void validarEmailDisponivel(String novoEmail, String emailAtual) {
        if (!novoEmail.equals(emailAtual) && iPessoaRepository.existsByEmail(novoEmail)) {
            throw new ResourceAlreadyExistsException("E-mail já cadastrado.");
        }
    }
}