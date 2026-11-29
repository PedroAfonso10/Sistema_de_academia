package com.example.academia.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Getter
@NoArgsConstructor
public class PessoaAtualizarRequestDTO {

    @Size(min = 3, max = 100)
    private String nome;

    @Email
    private String email;

    private LocalDate dataNascimento;
}
