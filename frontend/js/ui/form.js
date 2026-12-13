import { EMAIL_MAX, NOME_MAX } from "../domain/constants.js";
import { esc } from "./dom.js";

/** Campos compartilhados de cadastro inicial de pessoa (aluno ou funcionário). */
export const CAMPOS_NOVA_PESSOA = [
    { nome: "nome", rotulo: "Nome completo", tipo: "text", obrigatorio: true, maxlength: NOME_MAX },
    { nome: "email", rotulo: "E-mail", tipo: "email", obrigatorio: true, maxlength: EMAIL_MAX },
    { nome: "cpf", rotulo: "CPF", tipo: "text", obrigatorio: true, placeholder: "000.000.000-00" },
    { nome: "dataNascimento", rotulo: "Data de nascimento", tipo: "date", obrigatorio: true },
    { nome: "senha", rotulo: "Senha inicial", tipo: "password", obrigatorio: true },
];

/** Campos compartilhados de atualização cadastral (PessoaAtualizarRequestDTO). */
export const CAMPOS_PESSOA = (p = {}) => [
    { nome: "nome", rotulo: "Nome completo", tipo: "text", obrigatorio: true, maxlength: NOME_MAX, valor: p.nome },
    { nome: "email", rotulo: "E-mail", tipo: "email", obrigatorio: true, maxlength: EMAIL_MAX, valor: p.email },
    { nome: "dataNascimento", rotulo: "Data de nascimento", tipo: "date", obrigatorio: true, valor: p.dataNascimento },
];

/** Campo compartilhado para definição de senha de acesso (CriarContaRequestDTO). */
export const CAMPOS_CONTA = [
    { nome: "senha", rotulo: "Nova senha", tipo: "password", obrigatorio: true },
];

/** Renderiza um campo dinâmico de formulário em HTML seguro. */
export function campoHtml(c, prefixoId = "m-") {
    const id = `${prefixoId}${esc(c.nome)}`;
    if (c.tipo === "checkboxes") {
        const itens = (c.opcoes || [])
            .map((o) => `<label class="check check--normal">
          <input type="checkbox" name="${esc(c.nome)}" value="${esc(o.valor)}" ${o.marcado ? "checked" : ""}> ${esc(o.rotulo)}</label>`)
            .join("");
        return `<div class="campo" data-campo-grupo="${esc(c.nome)}" role="group" aria-label="${esc(c.rotulo)}"><span class="campo__rotulo">${esc(c.rotulo)}</span>
        ${itens || "<small>Cadastre uma modalidade ativa primeiro.</small>"}</div>`;
    }
    if (c.tipo === "select") {
        const ops = (c.opcoes || [])
            .map((o) => `<option value="${esc(o.valor)}"${o.valor === c.valor ? " selected" : ""}>${esc(o.rotulo)}</option>`)
            .join("");
        return `<div class="campo"><label for="${id}">${esc(c.rotulo)}</label>
        <select id="${id}" name="${esc(c.nome)}" ${c.numero ? 'data-num="1"' : ""} ${c.obrigatorio ? "required" : ""}>${ops}</select></div>`;
    }
    const attrs = [
        c.step ? `step="${esc(c.step)}"` : "",
        c.min !== undefined ? `min="${esc(c.min)}"` : "",
        c.maxlength !== undefined ? `maxlength="${esc(c.maxlength)}"` : "",
        c.placeholder ? `placeholder="${esc(c.placeholder)}"` : "",
        c.tipo === "number" ? 'data-num="1"' : "",
        c.obrigatorio ? "required" : "",
    ].filter(Boolean).join(" ");

    return `<div class="campo"><label for="${id}">${esc(c.rotulo)}</label>
      <input id="${id}" name="${esc(c.nome)}" type="${esc(c.tipo || "text")}" ${attrs}
        value="${esc(c.valor == null ? "" : c.valor)}"></div>`;
}

/** Renderiza campo informativo desabilitado para atributos imutáveis. */
export function campoSomenteLeituraHtml(id, rotulo, valor) {
    return `<div class="campo"><label for="dado-${esc(id)}">${esc(rotulo)}</label>
      <input id="dado-${esc(id)}" value="${esc(valor == null || valor === "" ? "—" : valor)}" disabled></div>`;
}

/** Lê campos nomeados de um formulário preservando senhas sem trim. */
export function lerForm(form) {
    const corpo = {};
    form.querySelectorAll("[name]").forEach((el) => {
        if (el.type === "checkbox") {
            corpo[el.name] = corpo[el.name] || [];
            if (el.checked) corpo[el.name].push(Number(el.value));
            return;
        }
        const v = el.type === "password" ? el.value : el.value.trim();
        if (v === "") corpo[el.name] = null;
        else corpo[el.name] = el.dataset.num ? Number(v) : v;
    });
    return corpo;
}
