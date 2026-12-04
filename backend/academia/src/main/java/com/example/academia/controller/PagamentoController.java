package com.example.academia.controller;

import com.example.academia.dto.request.PagamentoRequestDTO;
import com.example.academia.dto.response.PagamentoResponseDTO;
import com.example.academia.security.UsuarioAutenticado;
import com.example.academia.service.PagamentoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/pagamentos")
@RequiredArgsConstructor
public class PagamentoController {

    private final PagamentoService pagamentoService;

    @PostMapping
    public ResponseEntity<PagamentoResponseDTO> registrar(
            @Valid @RequestBody PagamentoRequestDTO pagamentoRequest,
            @AuthenticationPrincipal UsuarioAutenticado solicitante) {
        PagamentoResponseDTO pagamento = pagamentoService.registrar(pagamentoRequest, solicitante);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(pagamento);
    }

    @GetMapping
    public ResponseEntity<List<PagamentoResponseDTO>> listarPagamentos(
            @AuthenticationPrincipal UsuarioAutenticado solicitante) {
        List<PagamentoResponseDTO> pagamentos = pagamentoService.listarPagamentos(solicitante);
        return ResponseEntity.ok(pagamentos);
    }

    @GetMapping("/contrato/{contratoId}")
    public ResponseEntity<List<PagamentoResponseDTO>> listarPorContrato(
            @PathVariable long contratoId,
            @AuthenticationPrincipal UsuarioAutenticado solicitante) {
        List<PagamentoResponseDTO> pagamentos = pagamentoService.listarPorContrato(contratoId, solicitante);
        return ResponseEntity.ok(pagamentos);
    }
}