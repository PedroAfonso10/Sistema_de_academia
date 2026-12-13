import { ativo, toList } from "../domain/formatters.js";
import { validarNumeroContrato } from "../domain/validators.js";
import { $, esc, linhaVazia } from "./dom.js";
import { showError, showToast } from "./feedback.js";
import { abrirModal } from "./modal.js";

function exigirValidacao(mensagem, erro) {
    if (!mensagem) return;
    showError(mensagem, erro);
    throw new Error("validacao");
}

/**
 * Componente reutilizável de listagem e CRUD tabular para painéis administrativos.
 */
export function criarGerenciadorCrud(cfg) {
    const raiz = $(`aba-${cfg.aba}`);
    let cache = [];
    const colunas = cfg.colunas.length + 1;

    raiz.innerHTML = `
      <div class="card">
        <div class="card__cabecalho">
          <h2>${esc(cfg.titulo)}</h2>
          <div class="topbar__acoes">
            ${cfg.comInativos ? `<label class="check">
              <input type="checkbox" data-inativos> Mostrar inativos</label>` : ""}
            ${cfg.criar ? `<button class="btn btn--sm" data-novo type="button">${esc(cfg.criar.botao)}</button>` : ""}
          </div>
        </div>
        ${cfg.busca ? `<div class="campo"><input type="search" data-busca placeholder="Filtrar…" aria-label="Filtrar ${esc(cfg.titulo)}"></div>` : ""}
        ${cfg.filtroContrato ? `<form data-filtro-contrato class="grid-form" novalidate>
          <div class="campo">
            <label for="filtro-contrato-${esc(cfg.aba)}">Filtrar por contrato</label>
            <input id="filtro-contrato-${esc(cfg.aba)}" data-filtro-input type="number" min="1" placeholder="Número do contrato">
          </div>
          <div class="campo campo--acoes">
            <button class="btn btn--ghost" type="submit">Filtrar</button>
            <button class="btn btn--ghost" type="button" data-limpar-filtro>Limpar</button>
          </div>
        </form>` : ""}
        <div class="tabela-wrap"><table>
          <thead><tr>${cfg.colunas.map((c) => `<th>${esc(c.rotulo)}</th>`).join("")}<th>Ações</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>`;

    const tb = raiz.querySelector("tbody");
    const chkInativos = raiz.querySelector("[data-inativos]");
    const busca = raiz.querySelector("[data-busca]");
    const formFiltro = raiz.querySelector("[data-filtro-contrato]");
    const inputFiltro = raiz.querySelector("[data-filtro-input]");
    const btnLimparFiltro = raiz.querySelector("[data-limpar-filtro]");

    function render() {
        const termo = busca ? busca.value.trim().toLowerCase() : "";
        const lista = cache.filter(
            (o) => !termo || cfg.busca.some((k) => String(o[k] || "").toLowerCase().includes(termo))
        );
        if (!lista.length) {
            tb.innerHTML = linhaVazia(colunas, termo ? "Nada encontrado para esse filtro." : cfg.vazio);
            return;
        }
        tb.innerHTML = lista
            .map((o) => {
                const botoes = [];
                if (cfg.editar) botoes.push(`<button class="btn btn--ghost btn--sm" data-acao="editar" data-id="${esc(o.id)}">Editar</button>`);
                (cfg.extras || []).forEach((x) => {
                    if (!x.visivel || x.visivel(o)) {
                        botoes.push(`<button class="btn btn--ghost btn--sm" data-acao="${esc(x.acao)}" data-id="${esc(o.id)}">${esc(x.rotulo)}</button>`);
                    }
                });
                if (cfg.alternar && !(cfg.alternar.protegido && cfg.alternar.protegido(o))) {
                    botoes.push(
                        ativo(o)
                            ? `<button class="btn btn--danger btn--sm" data-acao="desativar" data-id="${esc(o.id)}">Desativar</button>`
                            : `<button class="btn btn--sm" data-acao="ativar" data-id="${esc(o.id)}">Reativar</button>`
                    );
                }
                return `<tr>${cfg.colunas.map((c) => `<td>${c.render(o)}</td>`).join("")}<td>${botoes.join("")}</td></tr>`;
            })
            .join("");
    }

    async function carregar() {
        const filtroTexto = inputFiltro ? inputFiltro.value.trim() : "";
        const filtroNumero = filtroTexto ? Number(filtroTexto) : null;
        if (filtroTexto) {
            const falhaFiltro = validarNumeroContrato(filtroNumero);
            if (falhaFiltro) {
                showToast(falhaFiltro, "erro");
                return;
            }
        }

        tb.innerHTML = linhaVazia(colunas, "Carregando…");
        try {
            cache = toList(await cfg.listar(chkInativos ? chkInativos.checked : false, filtroNumero));
            render();
        } catch {
            tb.innerHTML = linhaVazia(colunas, "Não foi possível carregar os dados.");
        }
    }

    if (chkInativos) chkInativos.addEventListener("change", carregar);
    if (busca) busca.addEventListener("input", render);
    if (formFiltro) {
        formFiltro.addEventListener("submit", (e) => {
            e.preventDefault();
            carregar();
        });
        btnLimparFiltro.addEventListener("click", () => {
            inputFiltro.value = "";
            carregar();
        });
    }

    if (cfg.criar) {
        raiz.querySelector("[data-novo]").addEventListener("click", async () => {
            let campos;
            try {
                campos = typeof cfg.criar.campos === "function" ? await cfg.criar.campos() : cfg.criar.campos;
            } catch {
                return;
            }
            if (!campos) return;

            abrirModal(cfg.criar.botao, campos, async (corpo, erro) => {
                if (cfg.criar.validar) {
                    exigirValidacao(cfg.criar.validar(corpo), erro);
                }
                const resultado = await cfg.criar.executar(corpo, erro);
                if (resultado && resultado.aviso) {
                    showToast(resultado.aviso, "erro");
                } else {
                    showToast(cfg.criar.sucesso, "ok");
                }
                carregar();
            }, "Salvar");
        });
    }

    tb.addEventListener("click", async (e) => {
        const btn = e.target.closest("button[data-acao]");
        if (!btn) return;
        const id = btn.dataset.id;
        const objeto = cache.find((o) => String(o.id) === id);
        const acao = btn.dataset.acao;

        if (acao === "editar") {
            let obj;
            let campos;
            try {
                obj = await cfg.editar.buscar(id);
                campos = await cfg.editar.campos(obj);
            } catch {
                return;
            }
            abrirModal(`Editar ${obj.nome || ""}`.trim(), campos, async (corpo, erro) => {
                if (cfg.editar.validar) {
                    exigirValidacao(cfg.editar.validar(corpo), erro);
                }
                await cfg.editar.salvar(id, corpo, erro);
                showToast("Alterações salvas.", "ok");
                carregar();
            });
        } else if (acao === "ativar" || acao === "desativar") {
            if (acao === "desativar" && !confirm("Desativar este registro?")) return;
            btn.disabled = true;
            try {
                await (acao === "ativar" ? cfg.alternar.ativar(id) : cfg.alternar.desativar(id));
                showToast(acao === "ativar" ? "Registro reativado." : "Registro desativado.", "ok");
                carregar();
            } catch {
                btn.disabled = false;
            }
        } else {
            const extra = (cfg.extras || []).find((x) => x.acao === acao);
            if (extra) await extra.executar(objeto, carregar, btn);
        }
    });

    return {
        carregar,
        filtrar: (valor) => {
            if (inputFiltro) inputFiltro.value = valor == null ? "" : String(valor);
        },
        filtroAtual: () => (inputFiltro ? inputFiltro.value.trim() : ""),
    };
}
