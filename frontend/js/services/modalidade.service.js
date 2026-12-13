import { ROUTES } from "../core/config.js";
import { apiFetch } from "../core/http.client.js";
import { toList } from "../domain/formatters.js";

/** Serviços REST para o recurso de modalidades. */
export const ModalidadeService = {
    async listar() {
        return toList(await apiFetch(ROUTES.modalidades.base));
    },

    buscarPorId(id, opcoes = {}) {
        return apiFetch(ROUTES.modalidades.porId(id), opcoes);
    },

    criar(dados, opcoes = {}) {
        return apiFetch(ROUTES.modalidades.base, {
            method: "POST",
            body: dados,
            ...opcoes,
        });
    },

    atualizar(id, dados, opcoes = {}) {
        return apiFetch(ROUTES.modalidades.porId(id), {
            method: "PATCH",
            body: dados,
            ...opcoes,
        });
    },

    ativar(id) {
        return apiFetch(ROUTES.modalidades.ativar(id), { method: "PATCH" });
    },

    desativar(id) {
        return apiFetch(ROUTES.modalidades.desativar(id), { method: "PATCH" });
    },
};
