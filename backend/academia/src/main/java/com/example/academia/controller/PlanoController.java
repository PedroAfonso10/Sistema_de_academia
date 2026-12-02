package com.example.academia.controller;

import com.example.academia.dto.request.PlanoRequestDTO;
import com.example.academia.dto.request.PlanoAtualizarRequestDTO;
import com.example.academia.dto.response.PlanoResponseDTO;
import com.example.academia.service.PlanoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/planos")
@RequiredArgsConstructor
public class PlanoController {

    private final PlanoService planoService;

    @PostMapping
    public ResponseEntity<PlanoResponseDTO> cadastrar(
            @Valid @RequestBody PlanoRequestDTO planoRequest) {
        PlanoResponseDTO plano = planoService.cadastrar(planoRequest);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(plano);
    }

    @GetMapping
    public ResponseEntity<List<PlanoResponseDTO>> listarPlanos() {
        List<PlanoResponseDTO> planos = planoService.listarPlanos();
        return ResponseEntity.ok(planos);
    }

    @GetMapping("/{planoId}")
    public ResponseEntity<PlanoResponseDTO> buscarPorId(@PathVariable long planoId) {
        PlanoResponseDTO plano = planoService.buscarPorId(planoId);
        return ResponseEntity.ok(plano);
    }

    @PatchMapping("/{planoId}")
    public ResponseEntity<PlanoResponseDTO> atualizar(
            @PathVariable long planoId,
            @Valid @RequestBody PlanoAtualizarRequestDTO planoRequest) {
        PlanoResponseDTO plano = planoService.atualizar(planoId, planoRequest);
        return ResponseEntity.ok(plano);
    }

    @PatchMapping("/{planoId}/ativar")
    public ResponseEntity<Void> ativar(@PathVariable long planoId) {
        planoService.ativar(planoId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{planoId}/desativar")
    public ResponseEntity<Void> desativar(@PathVariable long planoId) {
        planoService.desativar(planoId);
        return ResponseEntity.noContent().build();
    }
}