import { limparCpf } from "../domain/formatters.js";
import { badgeSituacao, esc, linhaVazia } from "./dom.js";
import { clearError, showError } from "./feedback.js";
import { campoHtml, lerForm } from "./form.js";

/** Cria um modal acessível com fechamento via Esc, clique externo e restauração de foco. */
export function criarModalBase(conteudoHtml, larguraClass = "") {
    const fundo = document.createElement("div");
    fundo.className = "modal-fundo";
    fundo.innerHTML = `<div class="modal ${larguraClass}" role="dialog" aria-modal="true">${conteudoHtml}</div>`;
    document.body.appendChild(fundo);

    const anterior = document.activeElement;
    const aoTeclar = (e) => {
        if (e.key === "Escape") fechar();
    };
    const fechar = () => {
        document.removeEventListener("keydown", aoTeclar);
        fundo.remove();
        if (anterior && typeof anterior.focus === "function") anterior.focus();
    };

    document.addEventListener("keydown", aoTeclar);
    fundo.querySelector("[data-fechar]").addEventListener("click", fechar);
    fundo.addEventListener("mousedown", (e) => {
        if (e.target === fundo) fechar();
    });

    return { fundo, modal: fundo.querySelector(".modal"), fechar };
}

/** Abre modal com formulário dinâmico e tratamento de erro inline. */
export function abrirModal(titulo, campos, aoEnviar, textoBotao = "Salvar") {
    const { modal, fechar } = criarModalBase(`
      <h2>${esc(titulo)}</h2>
      <div class="alerta" role="alert" hidden></div>
      <form novalidate>
        <div class="grid-form">${campos.map((c) => campoHtml(c)).join("")}</div>
        <div class="modal__acoes">
          <button type="button" class="btn btn--ghost" data-fechar>Cancelar</button>
          <button type="submit" class="btn">${esc(textoBotao)}</button>
        </div>
      </form>`);

    modal.setAttribute("aria-label", titulo);
    const form = modal.querySelector("form");
    const erro = modal.querySelector(".alerta");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearError(erro);

        const invalido = form.querySelector("input:invalid, select:invalid");
        if (invalido) {
            const rotulo = invalido.labels && invalido.labels[0] ? invalido.labels[0].textContent : invalido.name;
            showError(`Preencha corretamente o campo "${rotulo}".`, erro);
            return;
        }
        const vazioObrigatorio = Array.from(form.querySelectorAll("input[required]:not([type=password])"))
            .find((el) => !el.value.trim());
        if (vazioObrigatorio) {
            const rotulo = vazioObrigatorio.labels && vazioObrigatorio.labels[0]
                ? vazioObrigatorio.labels[0].textContent
                : vazioObrigatorio.name;
            showError(`Preencha o campo "${rotulo}".`, erro);
            return;
        }

        const corpo = lerForm(form);
        if (corpo.cpf !== undefined) corpo.cpf = limparCpf(corpo.cpf);

        const btn = form.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await aoEnviar(corpo, erro, form);
            fechar();
        } catch {
            /* erro exibido no modal */
        } finally {
            btn.disabled = false;
        }
    });

    const primeiro = form.querySelector("input, select");
    if (primeiro) primeiro.focus();
}

function renderCelulaDetalhe(celula) {
    if (celula && typeof celula === "object" && "badge" in celula) {
        return badgeSituacao(celula.badge);
    }
    return esc(celula == null || celula === "" ? "—" : celula);
}

/** Abre modal somente leitura para exibição de detalhes e tabelas associadas. */
export function abrirModalDetalhes(titulo, secoes) {
    const corpoHtml = (secoes || [])
        .map((secao) => {
            const partes = [];
            if (secao.subtitulo) partes.push(`<h3>${esc(secao.subtitulo)}</h3>`);
            if (Array.isArray(secao.itens) && secao.itens.length) {
                const itensHtml = secao.itens
                    .map((item) => {
                        const conteudo = item.badge
                            ? badgeSituacao(item.valor)
                            : esc(item.valor == null || item.valor === "" ? "—" : item.valor);
                        return `<div class="detalhes-lista__item"><dt>${esc(item.rotulo)}</dt><dd>${conteudo}</dd></div>`;
                    })
                    .join("");
                partes.push(`<dl class="detalhes-lista">${itensHtml}</dl>`);
            }
            if (secao.tabela) {
                const cols = secao.tabela.colunas || [];
                const linhas = secao.tabela.linhas || [];
                const thead = `<thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>`;
                const tbody = linhas.length
                    ? linhas.map((l) => `<tr>${l.map((cel) => `<td>${renderCelulaDetalhe(cel)}</td>`).join("")}</tr>`).join("")
                    : linhaVazia(cols.length || 1, secao.tabela.vazio || "Nenhum registro.");
                partes.push(`<div class="tabela-wrap"><table>${thead}<tbody>${tbody}</tbody></table></div>`);
            }
            return `<div class="detalhes-secao">${partes.join("")}</div>`;
        })
        .join("");

    const { modal } = criarModalBase(`
      <div class="card__cabecalho">
        <h2>${esc(titulo)}</h2>
        <button type="button" class="btn btn--ghost btn--sm" data-fechar>Fechar</button>
      </div>
      ${corpoHtml}`, "modal--largo");

    modal.setAttribute("aria-label", titulo);
    modal.querySelector("[data-fechar]").focus();
}
