import { clearToken, getToken } from "./auth.storage.js";

/** Erro HTTP padronizado retornado pela camada core. */
export class ApiError extends Error {
    constructor(mensagem, status, dados) {
        super(mensagem);
        this.name = "ApiError";
        this.status = status;
        this.dados = dados;
    }
}

let errorHandler = null;

/**
 * Registra o manipulador visual padrão para erros HTTP (inversão de dependência).
 */
export function setHttpErrorHandler(handler) {
    errorHandler = typeof handler === "function" ? handler : null;
}

function mensagemPadrao(status) {
    const mapa = {
        400: "Dados inválidos. Revise os campos e tente novamente.",
        401: "Sessão expirada ou credenciais inválidas.",
        403: "Você não tem permissão para esta ação.",
        404: "Registro não encontrado.",
        409: "Conflito: este registro já existe ou não pode ser alterado.",
        422: "Não foi possível processar os dados enviados.",
    };
    if (mapa[status]) return mapa[status];
    if (status >= 500) return "Erro no servidor. Tente novamente em instantes.";
    return `Erro inesperado (HTTP ${status}).`;
}

function extrairMensagem(dados, status) {
    if (dados && typeof dados === "object") {
        if (Array.isArray(dados.erros) && dados.erros.length) {
            return dados.erros.map((e) => e.mensagem || e.message || e).join(" · ");
        }
        if (Array.isArray(dados.errors) && dados.errors.length) {
            return dados.errors.map((e) => e.defaultMessage || e.message || e).join(" · ");
        }
        // "error" fica de fora: no erro padrão do Spring ele é genérico ("Bad Request", "Forbidden" etc.).
        const texto = dados.mensagem || dados.message || dados.erro || dados.detail;
        if (texto) return String(texto);
    }
    if (typeof dados === "string" && dados.trim()) return dados;
    return mensagemPadrao(status);
}

function notificarErro(mensagem, alvoErro, silencioso) {
    if (!silencioso && errorHandler) {
        errorHandler(mensagem, alvoErro);
    }
}

/**
 * Cliente HTTP central com suporte a JWT e parsing consistente de JSON/erros.
 */
export async function apiFetch(url, opcoes = {}) {
    const { method = "GET", body, auth = true, alvoErro, silencioso = false } = opcoes;

    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth) {
        const token = getToken();
        if (token) headers.Authorization = `Bearer ${token}`;
    }

    let resposta;
    try {
        resposta = await fetch(url, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch {
        const erro = new ApiError("Não foi possível conectar ao servidor. Verifique se a API está no ar.", 0);
        notificarErro(erro.message, alvoErro, silencioso);
        throw erro;
    }

    const texto = await resposta.text();
    let dados = null;
    if (texto) {
        try {
            dados = JSON.parse(texto);
        } catch {
            dados = texto;
        }
    }

    if (!resposta.ok) {
        const erro = new ApiError(extrairMensagem(dados, resposta.status), resposta.status, dados);

        if (auth && resposta.status === 401) {
            clearToken();
            if (!window.location.pathname.endsWith("login.html")) {
                window.location.href = "login.html";
            }
        }

        notificarErro(erro.message, alvoErro, silencioso);
        throw erro;
    }

    return dados;
}
