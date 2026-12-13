import { MSG_SENHA, corpoAlterarSenha } from "../domain/constants.js";
import { senhaValida, validarDadosAtualizacaoPessoa } from "../domain/validators.js";
import { AuthService } from "../services/auth.service.js";
import { $ } from "./dom.js";
import { clearError, showError, showToast } from "./feedback.js";
import { CAMPOS_PESSOA, campoHtml, campoSomenteLeituraHtml, lerForm } from "./form.js";

/** Carrega o primeiro nome do usuário logado na topbar. */
export function carregarSaudacao(buscarPerfil, fallback) {
    buscarPerfil({ silencioso: true })
        .then((pessoa) => {
            if (pessoa && pessoa.nome) {
                $("saudacao").textContent = `Olá, ${pessoa.nome.split(" ")[0]}`;
            }
        })
        .catch(() => {
            if (fallback) $("saudacao").textContent = fallback;
        });
}

/** Configura o formulário de alteração de senha própria. */
export function configurarAlterarSenha() {
    $("form-senha").addEventListener("submit", async (e) => {
        e.preventDefault();
        const erro = $("erro-senha");
        clearError(erro);

        const atual = $("senha-atual").value;
        const nova = $("senha-nova").value;
        const confirma = $("senha-confirma").value;

        if (!atual || !nova) return showError("Preencha a senha atual e a nova senha.", erro);
        if (!senhaValida(nova)) return showError(MSG_SENHA, erro);
        if (nova !== confirma) return showError("A confirmação não confere com a nova senha.", erro);

        const btn = e.target.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await AuthService.alterarPropriaSenha(corpoAlterarSenha(atual, nova), { alvoErro: erro });
            showToast("Senha alterada com sucesso.", "ok");
            e.target.reset();
        } catch {
            /* erro exibido no card */
        } finally {
            btn.disabled = false;
        }
    });
}

/** Configura a aba "Meus dados" com campos editáveis e campos somente leitura. */
export function configurarMeusDados({ buscarPerfil, atualizarPerfil, camposSomenteLeitura }) {
    let perfilCarregado = null;

    async function carregarDados() {
        const alvo = $("campos-dados");
        alvo.innerHTML = '<p class="vazio">Carregando…</p>';
        try {
            const perfil = await buscarPerfil({ alvoErro: $("erro-dados") });
            perfilCarregado = perfil;
            if (perfil && perfil.nome) {
                $("saudacao").textContent = `Olá, ${perfil.nome.split(" ")[0]}`;
            }
            const editaveis = CAMPOS_PESSOA(perfil).map((c) => campoHtml(c, "dado-")).join("");
            const extras = camposSomenteLeitura(perfil)
                .map(([id, rotulo, valor]) => campoSomenteLeituraHtml(id, rotulo, valor))
                .join("");
            alvo.innerHTML = editaveis + extras;
        } catch {
            alvo.innerHTML = "";
        }
    }

    $("form-dados").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!perfilCarregado) return;
        const erro = $("erro-dados");
        clearError(erro);

        const corpo = lerForm(e.target);
        const falha = validarDadosAtualizacaoPessoa(corpo);
        if (falha) {
            showError(falha, erro);
            return;
        }

        const btn = e.target.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await atualizarPerfil(corpo, { alvoErro: erro });
            showToast("Dados atualizados.", "ok");
            carregarDados();
        } catch {
            /* erro exibido no card */
        } finally {
            btn.disabled = false;
        }
    });

    return carregarDados;
}
