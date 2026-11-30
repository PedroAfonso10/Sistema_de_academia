package com.example.academia.controller;

import com.example.academia.dto.request.FuncionarioRequestDTO;
import com.example.academia.dto.request.PessoaAtualizarRequestDTO;
import com.example.academia.dto.response.FuncionarioResponseDTO;
import com.example.academia.model.enums.Perfil;
import com.example.academia.security.UsuarioAutenticado;
import com.example.academia.service.FuncionarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/funcionarios")
@RequiredArgsConstructor
public class FuncionarioController {

    private final FuncionarioService funcionarioService;

    @PostMapping("/cadastros")
    public ResponseEntity<FuncionarioResponseDTO> cadastrar(@Valid @RequestBody FuncionarioRequestDTO funcionarioDTO){
        FuncionarioResponseDTO funcionario = funcionarioService.cadastrar(funcionarioDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(funcionario);
    }

    @GetMapping("/{id}")
    public ResponseEntity<FuncionarioResponseDTO> buscarPorId(@AuthenticationPrincipal UsuarioAutenticado solicitante,
                                                        @PathVariable Long id) {
        return ResponseEntity.ok(funcionarioService.buscarPorId(solicitante, id));
    }

    // Somente ativos. Sem parâmetro: todos os ativos. Com parâmetro: filtra por perfil.
    @GetMapping
    public ResponseEntity<List<FuncionarioResponseDTO>> listarFuncionarios(
            @RequestParam(required = false) Perfil perfil) {
        return ResponseEntity.ok(funcionarioService.listarFuncionarios(perfil));
    }

    // Inclui inativos. Sem parâmetro: todos. Com parâmetro: filtra por perfil.
    @GetMapping("/todos")
    public ResponseEntity<List<FuncionarioResponseDTO>> listarTodosFuncionarios(
            @RequestParam(required = false) Perfil perfil) {
        return ResponseEntity.ok(funcionarioService.listarTodosFuncionarios(perfil));
    }

    @PutMapping("/{id}")
    public ResponseEntity<FuncionarioResponseDTO> atualizar(@AuthenticationPrincipal UsuarioAutenticado solicitante,
                                                      @PathVariable Long id,
                                                      @Valid @RequestBody PessoaAtualizarRequestDTO funcionarioDTO) {
        return ResponseEntity.ok(funcionarioService.atualizar(solicitante, id, funcionarioDTO));
    }

    @PatchMapping("/{id}/reativar")
    public ResponseEntity<Void> ativar(@PathVariable Long id) {
        funcionarioService.ativar(id);
        return ResponseEntity.noContent().build();
    }

    // Desativação lógica
    @PatchMapping("/{id}/desativar")
    public ResponseEntity<Void> desativar(@PathVariable Long id) {
        funcionarioService.desativar(id);
        return ResponseEntity.noContent().build();
    }
}
