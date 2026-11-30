package com.example.academia.dto.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class ModalidadeAtualizarRequestDTO {
    @Pattern(regexp = ".*\\S.*", message = "Nome não pode ser vazio")
    @Size(max = 100, message = "Nome deve ter no máximo 100 caracteres")
    private String nome;

    @Pattern(regexp = ".*\\S.*", message = "Descrição não pode ser vazia")
    private String descricao;
}
