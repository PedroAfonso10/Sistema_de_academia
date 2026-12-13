import { ROUTES } from "../core/config.js";
import { apiFetch } from "../core/http.client.js";
import { toList } from "../domain/formatters.js";

/** Serviços REST para o recurso de pagamentos. */
export const PagamentoService = {
    async listar(contratoId = null) {
        const rota = contratoId ? ROUTES.pagamentos.porContrato(contratoId) : ROUTES.pagamentos.base;
        return toList(await apiFetch(rota));
    },

    async listarPorContrato(contratoId) {
        return toList(await apiFetch(ROUTES.pagamentos.porContrato(contratoId)));
    },

    registrar(dados, opcoes = {}) {
        return apiFetch(ROUTES.pagamentos.base, {
            method: "POST",
            body: dados,
            ...opcoes,
        });
    },
};
