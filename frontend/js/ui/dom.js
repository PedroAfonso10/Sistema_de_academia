import { ativo } from "../domain/formatters.js";

/** Atalho para document.getElementById. */
export function $(id) {
    return document.getElementById(id);
}

/** Escapa texto dinâmico antes de inserir em HTML para prevenir XSS. */
export function esc(valor) {
    const d = document.createElement("div");
    d.textContent = valor == null ? "" : String(valor);
    return d.innerHTML;
}

/** Gera linha de tabela para estados vazios ou carregamento. */
export function linhaVazia(colunas, texto) {
    return `<tr><td class="vazio" colspan="${colunas}">${esc(texto)}</td></tr>`;
}

/** Renderiza badge de situação para contratos e pagamentos. */
export function badgeSituacao(texto) {
    const t = String(texto || "").toUpperCase();
    let classe = "badge--warn";
    if (["ATIVO", "ATIVA", "PAGO", "CONFIRMADO", "VIGENTE", "REGISTRADO"].includes(t)) classe = "badge--ok";
    if (t.startsWith("CANCEL") || t.startsWith("INATIV") || t === "VENCIDO" || t === "ENCERRADO") classe = "badge--off";
    return `<span class="badge ${classe}">${esc(texto || "—")}</span>`;
}

/** Renderiza badge booleano Ativo/Inativo. */
export function badgeAtivo(obj) {
    return ativo(obj)
        ? '<span class="badge badge--ok">Ativo</span>'
        : '<span class="badge badge--off">Inativo</span>';
}
