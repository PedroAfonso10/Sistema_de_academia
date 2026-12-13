import { setHttpErrorHandler } from "../core/http.client.js";

/** Exibe notificação flutuante temporária na tela. */
export function showToast(mensagem, tipo = "erro") {
    let area = document.getElementById("toasts");
    if (!area) {
        area = document.createElement("div");
        area.id = "toasts";
        area.setAttribute("aria-live", "polite");
        document.body.appendChild(area);
    }
    const el = document.createElement("div");
    el.className = `toast toast--${tipo}`;
    el.textContent = mensagem;
    area.appendChild(el);
    setTimeout(() => el.remove(), 5000);
}

/** Exibe mensagem de sucesso dentro de um alerta inline. */
export function showSuccess(mensagem, alvo) {
    if (!alvo) {
        showToast(mensagem, "ok");
        return;
    }
    alvo.textContent = mensagem;
    alvo.hidden = false;
}

/** Exibe erro em um alerta inline ou como toast quando sem alvo. */
export function showError(mensagem, alvo) {
    if (alvo) {
        alvo.textContent = mensagem;
        alvo.hidden = false;
    } else {
        showToast(mensagem, "erro");
    }
}

/** Limpa e oculta um alerta inline. */
export function clearError(alvo) {
    if (!alvo) return;
    alvo.textContent = "";
    alvo.hidden = true;
}

/** Registra o exibidor padrão para erros lançados pelo cliente HTTP. */
export function inicializarFeedbackHttp() {
    setHttpErrorHandler((mensagem, alvoErro) => showError(mensagem, alvoErro));
}

inicializarFeedbackHttp();
