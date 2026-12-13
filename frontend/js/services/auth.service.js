import { ROUTES } from "../core/config.js";
import { apiFetch } from "../core/http.client.js";

/** Serviços de autenticação e contas de acesso. */
export const AuthService = {
    login(credenciais, opcoes = {}) {
        return apiFetch(ROUTES.auth.login, {
            method: "POST",
            body: credenciais,
            auth: false,
            ...opcoes,
        });
    },

    alterarPropriaSenha(dados, opcoes = {}) {
        return apiFetch(ROUTES.auth.senha, {
            method: "PUT",
            body: dados,
            ...opcoes,
        });
    },

    definirSenhaConta(pessoaId, senha, opcoes = {}) {
        return apiFetch(ROUTES.auth.conta(pessoaId), {
            method: "PUT",
            body: { senha },
            ...opcoes,
        });
    },
};
