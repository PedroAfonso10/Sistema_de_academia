import { PAGINAS_POR_PAPEL } from "./config.js";

const TOKEN_KEY = "token";

/** Recupera o token JWT salvo no navegador. */
export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

/** Armazena o token JWT no navegador. */
export function setToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
}

/** Remove o token JWT armazenado. */
export function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
}

/** Decodifica o payload base64url de um JWT sem dependências externas. */
export function decodeJwt(token) {
    try {
        const parte = token.split(".")[1];
        const base64 = parte.replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
        const json = decodeURIComponent(
            atob(padded)
                .split("")
                .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`)
                .join("")
        );
        return JSON.parse(json);
    } catch {
        return null;
    }
}

/** Retorna { id, papel, exp } ou null se ausente, inválido ou expirado. */
export function getSessao() {
    const token = getToken();
    if (!token) return null;

    const payload = decodeJwt(token);
    const id = Number(payload && payload.sub);
    if (!payload || !payload.papel || !Number.isInteger(id) || id <= 0) {
        clearToken();
        return null;
    }
    if (payload.exp && payload.exp * 1000 < Date.now()) {
        clearToken();
        return null;
    }
    return { id, papel: payload.papel, exp: payload.exp };
}

/** Encerra a sessão local e redireciona para o login. */
export function logout() {
    clearToken();
    window.location.href = "login.html";
}

/** Garante sessão autenticada e papel permitido na página atual. */
export function requireAuth(papeisPermitidos) {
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
