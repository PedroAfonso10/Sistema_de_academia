import { ROUTES } from "../core/config.js";
import { apiFetch } from "../core/http.client.js";
import { toList } from "../domain/formatters.js";

/** Serviços REST para o recurso de funcionários. */
export const FuncionarioService = {
    async listar(incluirInativos = false) {
        const rota = incluirInativos ? ROUTES.funcionarios.todos : ROUTES.funcionarios.listar;
        return toList(await apiFetch(rota));
    },

    buscarPorId(id, opcoes = {}) {
        return apiFetch(ROUTES.funcionarios.porId(id), opcoes);
    },

    cadastrar(dados, opcoes = {}) {
        return apiFetch(ROUTES.funcionarios.cadastros, {
            method: "POST",
            body: dados,
            ...opcoes,
        });
    },

    atualizar(id, dados, opcoes = {}) {
        return apiFetch(ROUTES.funcionarios.porId(id), {
            method: "PUT",
            body: dados,
            ...opcoes,
        });
    },

    ativar(id) {
        return apiFetch(ROUTES.funcionarios.reativar(id), { method: "PATCH" });
    },

    desativar(id) {
        return apiFetch(ROUTES.funcionarios.desativar(id), { method: "PATCH" });
    },
};
