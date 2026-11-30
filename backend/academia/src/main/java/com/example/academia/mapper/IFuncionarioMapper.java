package com.example.academia.mapper;

import com.example.academia.dto.request.FuncionarioRequestDTO;
import com.example.academia.dto.response.FuncionarioResponseDTO;
import com.example.academia.model.entity.Funcionario;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface IFuncionarioMapper {
    Funcionario toEntity(FuncionarioRequestDTO funcionarioRequest);
    FuncionarioResponseDTO toResponse(Funcionario funcionario);
    List<FuncionarioResponseDTO> toResponseAll(List<Funcionario> funcionarios);
}
