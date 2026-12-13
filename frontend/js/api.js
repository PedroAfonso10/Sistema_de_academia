/* Cliente HTTP + sessão (JWT). Depende de routes.js. Scripts simples, sem módulos. */

const TOKEN_KEY = "token";

/* ---------- Sessão / JWT ---------- */

function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
}

/* Decodifica o payload do JWT (base64url -> JSON), sem biblioteca externa. */
function decodeJwt(token) {
    try {
        const parte = token.split(".")[1];
        const base64 = parte.replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
        const json = decodeURIComponent(
            atob(padded)
                .split("")
                .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
                .join("")
        );
        return JSON.parse(json);
    } catch {
        return null;
    }
}

/* Retorna { id, papel, exp } ou null se não houver token válido/expirado. */
function getSessao() {
    const token = getToken();
    if (!token) return null;
    const payload = decodeJwt(token);
    const id = payload ? Number(payload.sub) : NaN;
    if (!payload || !payload.papel || !Number.isFinite(id)) return null;
    if (payload.exp && payload.exp * 1000 < Date.now()) {
        clearToken();
        return null;
    }
    return { id, papel: payload.papel, exp: payload.exp };
}

function logout() {
    clearToken();
    window.location.href = "login.html";
}

/* Use no topo de cada página protegida: requireAuth(["ALUNO"]). */
function requireAuth(papeisPermitidos) {
    const sessao = getSessao();
    if (!sessao) {
        window.location.href = "login.html";
        return null;
    }
    if (papeisPermitidos && !papeisPermitidos.includes(sessao.papel)) {
        window.location.href = PAGINAS_POR_PAPEL[sessao.papel] || "login.html";
        return null;
    }
    return sessao;
}

/* ---------- Feedback na tela ---------- */

function showToast(mensagem, tipo = "erro") {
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

function setAlert(alvo, mensagem) {
    alvo.textContent = mensagem;
    alvo.hidden = false;
}

/* Mostra o erro dentro de um elemento (ex.: #erro do formulário) ou, sem alvo, como toast. */
function showError(mensagem, alvo) {
    if (alvo) {
        setAlert(alvo, mensagem);
    } else {
        showToast(mensagem, "erro");
    }
}

function showSuccess(mensagem, alvo) {
    if (alvo) {
        setAlert(alvo, mensagem);
    } else {
        showToast(mensagem, "ok");
    }
}

function clearError(alvo) {
    if (alvo) {
        alvo.textContent = "";
        alvo.hidden = true;
    }
}

/* ---------- Fetch ---------- */

class ApiError extends Error {
    constructor(mensagem, status, dados) {
        super(mensagem);
        this.status = status;
        this.dados = dados;
    }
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
        // "error" fica de fora: no erro padrão do Spring ele é só "Bad Request", "Forbidden" etc.
        const texto = dados.mensagem || dados.message || dados.erro || dados.detail;
        if (texto) return String(texto);
    }
    if (typeof dados === "string" && dados.trim()) return dados;
    return mensagemPadrao(status);
}

/*
 * apiFetch(url, { method, body, auth, alvoErro, silencioso })
 *  - url: use as rotas de ROUTES
 *  - body: objeto (vira JSON)
 *  - auth: false para rotas públicas (login); padrão true
 *  - alvoErro: elemento onde exibir o erro (senão vira toast)
 *  - silencioso: true para não exibir erro (apenas lançar)
 * Retorna o JSON da resposta (ou null se 204). Lança ApiError em falhas.
 */
async function apiFetch(url, opcoes = {}) {
    const { method = "GET", body, auth = true, alvoErro, silencioso = false } = opcoes;

    const headers = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth) {
        const token = getToken();
        if (token) headers["Authorization"] = `Bearer ${token}`;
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
        if (!silencioso) showError(erro.message, alvoErro);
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

        // Token vencido em página protegida: volta ao login.
        if (auth && resposta.status === 401) {
            clearToken();
            if (!window.location.pathname.endsWith("login.html")) {
                window.location.href = "login.html";
            }
        }

        if (!silencioso) showError(erro.message, alvoErro);
        throw erro;
    }

    return dados;
}
