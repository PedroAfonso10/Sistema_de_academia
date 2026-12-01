package com.example.academia.mapper;

import com.example.academia.dto.request.PlanoRequestDTO;
import com.example.academia.dto.response.PlanoResponseDTO;
import com.example.academia.model.entity.Modalidade;
import com.example.academia.model.entity.Plano;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import java.util.List;

@Mapper(componentModel = "spring", uses = IModalidadeMapper.class)
public interface IPlanoMapper {

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "ativo", ignore = true)
    Plano toEntity(PlanoRequestDTO planoRequestDTO);
    PlanoResponseDTO toResponse(Plano plano, List<Modalidade> modalidades);
}
