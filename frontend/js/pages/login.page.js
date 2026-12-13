import { clearToken, getSessao, setToken } from "../core/auth.storage.js";
import { PAGINAS_POR_PAPEL } from "../core/config.js";
import { AuthService } from "../services/auth.service.js";
import { $ } from "../ui/dom.js";
import { clearError, showError } from "../ui/feedback.js";

const form = $("form-login");
const erro = $("erro");
const btn = $("btn-entrar");
const escolhaAdmin = $("escolha-admin");
const btnSair = $("btn-sair");

function mostrarEscolhaAdmin() {
    form.hidden = true;
    escolhaAdmin.hidden = false;
}

function redirecionar(sessao) {
    if (sessao.papel === "ADMIN") {
        mostrarEscolhaAdmin();
        return;
    }
    const destino = PAGINAS_POR_PAPEL[sessao.papel];
    if (destino) {
        window.location.href = destino;
    } else {
        clearToken();
        showError("Perfil de acesso não reconhecido.", erro);
    }
}

const sessaoAtual = getSessao();
if (sessaoAtual) redirecionar(sessaoAtual);

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearError(erro);

    const identificador = form.identificador.value.trim();
    const senha = form.senha.value;

    if (!identificador || !senha) {
        showError("Informe o identificador e a senha.", erro);
        return;
    }

    btn.disabled = true;
    btn.textContent = "Entrando…";

    try {
        const dados = await AuthService.login({ identificador, senha }, { alvoErro: erro });
        if (!dados || !dados.token) {
            showError("Resposta inesperada do servidor: token ausente.", erro);
            return;
        }

        setToken(dados.token);
        const sessao = getSessao();
        if (!sessao) {
            showError("Token inválido recebido do servidor.", erro);
            return;
        }
        redirecionar(sessao);
    } catch {
        /* erro exibido em #erro pelo manipulador HTTP */
    } finally {
        btn.disabled = false;
        btn.textContent = "Entrar";
    }
});

btnSair.addEventListener("click", () => {
    clearToken();
    escolhaAdmin.hidden = true;
    form.hidden = false;
    form.reset();
    form.identificador.focus();
});
