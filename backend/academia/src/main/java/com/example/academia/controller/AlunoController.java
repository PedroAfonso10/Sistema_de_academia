package com.example.academia.controller;

import com.example.academia.dto.request.AlunoRequestDTO;
import com.example.academia.dto.request.PessoaAtualizarRequestDTO;
import com.example.academia.dto.request.AlunoAutoCadastroRequestDTO;
import com.example.academia.dto.response.AlunoResponseDTO;
import com.example.academia.security.UsuarioAutenticado;
import com.example.academia.service.AlunoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/alunos")
@RequiredArgsConstructor
public class AlunoController {

    private final AlunoService alunoService;

    @PostMapping("/autocadastro")
    public ResponseEntity<AlunoResponseDTO> autoCadastro(@Valid @RequestBody AlunoAutoCadastroRequestDTO alunoDTO){
        AlunoResponseDTO aluno = alunoService.autoCadastrar(alunoDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(aluno);
    }

    @PostMapping("/cadastros")
    public ResponseEntity<AlunoResponseDTO> cadastrar(@Valid @RequestBody AlunoRequestDTO alunoDTO){
        AlunoResponseDTO aluno = alunoService.cadastrar(alunoDTO);
        return ResponseEntity.status(HttpStatus.CREATED).body(aluno);
    }

    @GetMapping("/{id}")
    public ResponseEntity<AlunoResponseDTO> buscarPorId(@AuthenticationPrincipal UsuarioAutenticado solicitante,
                                                        @PathVariable Long id) {
        return ResponseEntity.ok(alunoService.buscarPorId(solicitante, id));
    }

    // Somente alunos ativos.
    @GetMapping
    public ResponseEntity<List<AlunoResponseDTO>> listarAlunos() {
        return ResponseEntity.ok(alunoService.listarAlunos());
    }

    // Todos os alunos, incluindo inativos.
    @GetMapping("/todos")
    public ResponseEntity<List<AlunoResponseDTO>> listarTodosAlunos() {
        return ResponseEntity.ok(alunoService.listarTodosAlunos());
    }

    @PutMapping("/{id}")
    public ResponseEntity<AlunoResponseDTO> atualizar(@AuthenticationPrincipal UsuarioAutenticado solicitante,
                                                      @PathVariable Long id,
                                                      @Valid @RequestBody PessoaAtualizarRequestDTO alunoDTO) {
        return ResponseEntity.ok(alunoService.atualizar(solicitante, id, alunoDTO));
    }

    @PatchMapping("/{id}/reativar")
    public ResponseEntity<Void> ativar(@PathVariable Long id) {
        alunoService.ativar(id);
        return ResponseEntity.noContent().build();
    }

    // Desativação lógica
    @PatchMapping("/{id}/desativar")
    public ResponseEntity<Void> desativar(@PathVariable Long id) {
        alunoService.desativar(id);
        return ResponseEntity.noContent().build();
    }

}
