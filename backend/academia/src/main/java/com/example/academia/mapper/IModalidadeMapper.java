package com.example.academia.mapper;

import com.example.academia.dto.request.ModalidadeRequestDTO;
import com.example.academia.dto.response.ModalidadeResponseDTO;
import com.example.academia.model.entity.Modalidade;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface IModalidadeMapper {
    Modalidade toEntity(ModalidadeRequestDTO modalidadeRequestDTO);
    ModalidadeResponseDTO toResponse(Modalidade modalidade);
    List<ModalidadeResponseDTO> toResponseList(List<Modalidade> modalidades);
}
