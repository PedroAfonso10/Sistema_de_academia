package com.example.academia.mapper;

import com.example.academia.dto.response.ContratoResponseDTO;
import com.example.academia.model.entity.Contrato;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface IContratoMapper {

    @Mapping(target = "nomeAluno", source = "aluno.nome")
    @Mapping(target = "nomePlano", source = "plano.nome")
    @Mapping(target = "matricula", source = "aluno.matricula")
    ContratoResponseDTO toResponse(Contrato contrato);
}