import { ROTULOS_FORMA_PAGAMENTO } from "./constants.js";

/** Remove caracteres não numéricos de um CPF. */
export function limparCpf(valor) {
    return String(valor || "").replace(/\D/g, "");
}

/** Indica se um registro de catálogo ou pessoa está ativo. */
export function ativo(obj) {
    return Boolean(obj) && obj.ativo !== false;
}

/** Converte respostas em array ou Page.content para lista simples. */
export function toList(dados) {
    if (Array.isArray(dados)) return dados;
    if (dados && Array.isArray(dados.content)) return dados.content;
    return [];
}

/** Formata valor numérico em moeda BRL. */
export function moeda(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "—";
}

/** Formata string ISO de data ou data/hora para pt-BR. */
export function formatarData(valor) {
    if (!valor) return "—";
    const s = String(valor);
    const d = new Date(s.length === 10 ? `${s}T00:00:00` : s);
    return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString("pt-BR");
}

/** Retorna a data local atual no formato YYYY-MM-DD. */
export function dataHojeLocalIso() {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const dia = String(agora.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

/** Formata um CPF de 11 dígitos como 000.000.000-00. */
export function formatarCpf(cpf) {
    const digitos = limparCpf(cpf);
    if (digitos.length !== 11) return cpf || "—";
    return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

/** Retorna rótulo legível para FormaPagamento. */
export function formatarFormaPagamento(forma) {
    if (!forma) return "—";
    const chave = String(forma).toUpperCase();
    return ROTULOS_FORMA_PAGAMENTO[chave] || chave;
}

/** Lista nomes das modalidades vinculadas a um plano. */
export function formatarModalidades(plano) {
    const lista = Array.isArray(plano && plano.modalidades) ? plano.modalidades : [];
    return lista.map((m) => m.nome).filter(Boolean).join(", ") || "—";
}
