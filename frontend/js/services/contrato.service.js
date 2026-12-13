import { ROUTES } from "../core/config.js";
import { apiFetch } from "../core/http.client.js";
import { toList } from "../domain/formatters.js";

/** Serviços REST para o recurso de contratos. */
export const ContratoService = {
    async listar() {
        return toList(await apiFetch(ROUTES.contratos.base));
    },

    buscarPorId(id, opcoes = {}) {
        return apiFetch(ROUTES.contratos.porId(id), opcoes);
    },

    criar(dados, opcoes = {}) {
        return apiFetch(ROUTES.contratos.base, {
            method: "POST",
            body: dados,
            ...opcoes,
        });
    },

    cancelar(id) {
        return apiFetch(ROUTES.contratos.cancelar(id), { method: "PATCH" });
    },
};
