package com.example.academia.controller;

import com.example.academia.dto.request.ContratoRequestDTO;
import com.example.academia.dto.response.ContratoResponseDTO;
import com.example.academia.security.UsuarioAutenticado;
import com.example.academia.service.ContratoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/contratos")
@RequiredArgsConstructor
public class ContratoController {

    private final ContratoService contratoService;

    @PostMapping
    public ResponseEntity<ContratoResponseDTO> assinar(
            @Valid @RequestBody ContratoRequestDTO contratoRequest,
            @AuthenticationPrincipal UsuarioAutenticado solicitante) {
        ContratoResponseDTO contrato = contratoService.assinar(contratoRequest, solicitante);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(contrato);
    }

    @GetMapping
    public ResponseEntity<List<ContratoResponseDTO>> listarContratos(
            @AuthenticationPrincipal UsuarioAutenticado solicitante) {
        List<ContratoResponseDTO> contratos = contratoService.listarContratos(solicitante);
        return ResponseEntity.ok(contratos);
    }

    @GetMapping("/{contratoId}")
    public ResponseEntity<ContratoResponseDTO> buscarPorId(
            @PathVariable long contratoId,
            @AuthenticationPrincipal UsuarioAutenticado solicitante) {
        ContratoResponseDTO contrato = contratoService.buscarPorId(contratoId, solicitante);
        return ResponseEntity.ok(contrato);
    }

    @PatchMapping("/{contratoId}/cancelar")
    public ResponseEntity<Void> cancelar(
            @PathVariable long contratoId,
            @AuthenticationPrincipal UsuarioAutenticado solicitante) {
        contratoService.cancelar(contratoId, solicitante);
        return ResponseEntity.noContent().build();
    }
}