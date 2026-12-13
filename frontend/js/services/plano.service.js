import { ROUTES } from "../core/config.js";
import { apiFetch } from "../core/http.client.js";
import { toList } from "../domain/formatters.js";

/** Serviços REST para o recurso de planos. */
export const PlanoService = {
    async listar() {
        return toList(await apiFetch(ROUTES.planos.base));
    },

    buscarPorId(id, opcoes = {}) {
        return apiFetch(ROUTES.planos.porId(id), opcoes);
    },

    criar(dados, opcoes = {}) {
        return apiFetch(ROUTES.planos.base, {
            method: "POST",
            body: dados,
            ...opcoes,
        });
    },

    atualizar(id, dados, opcoes = {}) {
        return apiFetch(ROUTES.planos.porId(id), {
            method: "PATCH",
            body: dados,
            ...opcoes,
        });
    },

    ativar(id) {
        return apiFetch(ROUTES.planos.ativar(id), { method: "PATCH" });
    },

    desativar(id) {
        return apiFetch(ROUTES.planos.desativar(id), { method: "PATCH" });
    },
};
