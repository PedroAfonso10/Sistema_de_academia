package com.example.academia.controller;

import com.example.academia.dto.request.ModalidadeRequestDTO;
import com.example.academia.dto.request.ModalidadeAtualizarRequestDTO;
import com.example.academia.dto.response.ModalidadeResponseDTO;
import com.example.academia.service.ModalidadeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/modalidades")
@RequiredArgsConstructor
public class ModalidadeController {

    private final ModalidadeService modalidadeService;

    @PostMapping
    public ResponseEntity<ModalidadeResponseDTO> cadastrar(
            @Valid @RequestBody ModalidadeRequestDTO modalidadeRequest) {
        ModalidadeResponseDTO modalidade = modalidadeService.cadastrar(modalidadeRequest);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(modalidade);
    }

    @GetMapping
    public ResponseEntity<List<ModalidadeResponseDTO>> listarModalidades() {
        List<ModalidadeResponseDTO> modalidades = modalidadeService.listarModalidades();
        return ResponseEntity.ok(modalidades);
    }

    @GetMapping("/{modalidadeId}")
    public ResponseEntity<ModalidadeResponseDTO> buscarPorId(@PathVariable long modalidadeId) {
        ModalidadeResponseDTO modalidade = modalidadeService.buscarPorId(modalidadeId);
        return ResponseEntity.ok(modalidade);
    }

    @PatchMapping("/{modalidadeId}")
    public ResponseEntity<ModalidadeResponseDTO> atualizar(
            @PathVariable long modalidadeId,
            @Valid @RequestBody ModalidadeAtualizarRequestDTO modalidadeRequest) {
        ModalidadeResponseDTO modalidade = modalidadeService.atualizar(modalidadeId, modalidadeRequest);
        return ResponseEntity.ok(modalidade);
    }

    @PatchMapping("/{modalidadeId}/ativar")
    public ResponseEntity<Void> ativar(@PathVariable long modalidadeId) {
        modalidadeService.ativar(modalidadeId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{modalidadeId}/desativar")
    public ResponseEntity<Void> desativar(@PathVariable long modalidadeId) {
        modalidadeService.desativar(modalidadeId);
        return ResponseEntity.noContent().build();
    }
}