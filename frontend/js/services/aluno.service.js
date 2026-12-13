import { ROUTES } from "../core/config.js";
import { apiFetch } from "../core/http.client.js";
import { toList } from "../domain/formatters.js";

/** Serviços REST para o recurso de alunos. */
export const AlunoService = {
    autocadastro(dados, opcoes = {}) {
        return apiFetch(ROUTES.alunos.autocadastro, {
            method: "POST",
            body: dados,
            auth: false,
            ...opcoes,
        });
    },

    async listar(incluirInativos = false) {
        const rota = incluirInativos ? ROUTES.alunos.todos : ROUTES.alunos.listar;
        return toList(await apiFetch(rota));
    },

    buscarPorId(id, opcoes = {}) {
        return apiFetch(ROUTES.alunos.porId(id), opcoes);
    },

    cadastrar(dados, opcoes = {}) {
        return apiFetch(ROUTES.alunos.cadastros, {
            method: "POST",
            body: dados,
            ...opcoes,
        });
    },

    atualizar(id, dados, opcoes = {}) {
        return apiFetch(ROUTES.alunos.porId(id), {
            method: "PUT",
            body: dados,
            ...opcoes,
        });
    },

    ativar(id) {
        return apiFetch(ROUTES.alunos.reativar(id), { method: "PATCH" });
    },

    desativar(id) {
        return apiFetch(ROUTES.alunos.desativar(id), { method: "PATCH" });
    },
};
