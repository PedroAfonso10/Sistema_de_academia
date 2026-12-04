package com.example.academia.mapper;

import com.example.academia.dto.response.PagamentoResponseDTO;
import com.example.academia.model.entity.Pagamento;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface IPagamentoMapper {

    @Mapping(source = "contrato.id", target = "contratoId")
    @Mapping(source = "valor", target = "valorPagamento")
    PagamentoResponseDTO toResponse(Pagamento pagamento);
}