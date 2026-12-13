/* Utilitários compartilhados de UI, formatação, validação, modais e abas.
 * Depende de routes.js e api.js. Scripts simples, sem módulos. */

const SENHA_MIN = 6;
const SENHA_MAX = 72;
const NOME_MAX = 100;
const NOME_MIN_ATUALIZACAO = 3;
const EMAIL_MAX = 100;
const MSG_SENHA = `A senha deve ter entre ${SENHA_MIN} e ${SENHA_MAX} caracteres.`;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ---------- DOM & Formatação ---------- */

function $(id) {
    return document.getElementById(id);
}

function esc(valor) {
    const d = document.createElement("div");
    d.textContent = valor == null ? "" : String(valor);
    return d.innerHTML;
}

function toList(dados) {
    if (Array.isArray(dados)) return dados;
    if (dados && Array.isArray(dados.content)) return dados.content;
    return [];
}

function moeda(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "—";
}

function data(valor) {
    if (!valor) return "—";
    const s = String(valor);
    const d = new Date(s.length === 10 ? `${s}T00:00:00` : s);
    return Number.isNaN(d.getTime()) ? esc(s) : d.toLocaleDateString("pt-BR");
}

function dataHojeLocalIso() {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const dia = String(agora.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

function formatarCpf(cpf) {
    const digitos = limparCpf(cpf);
    if (digitos.length !== 11) return cpf || "—";
    return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

const ROTULOS_FORMA_PAGAMENTO = {
    PIX: "Pix",
    CARTAO: "Cartão",
    BOLETO: "Boleto",
    DINHEIRO: "Dinheiro",
};

function formatarFormaPagamento(forma) {
    if (!forma) return "—";
    const chave = String(forma).toUpperCase();
    return ROTULOS_FORMA_PAGAMENTO[chave] || chave;
}

function formatarModalidades(plano) {
    const lista = Array.isArray(plano && plano.modalidades) ? plano.modalidades : [];
    return lista.map((m) => m.nome).filter(Boolean).join(", ") || "—";
}

function linhaVazia(colunas, texto) {
    return `<tr><td class="vazio" colspan="${colunas}">${esc(texto)}</td></tr>`;
}

function ativo(obj) {
    return Boolean(obj) && obj.ativo !== false;
}

function badgeSituacao(texto) {
    const t = String(texto || "").toUpperCase();
    let classe = "badge--warn";
    if (["ATIVO", "ATIVA", "PAGO", "CONFIRMADO", "VIGENTE", "REGISTRADO"].includes(t)) classe = "badge--ok";
    if (t.startsWith("CANCEL") || t.startsWith("INATIV") || t === "VENCIDO" || t === "ENCERRADO") classe = "badge--off";
    return `<span class="badge ${classe}">${esc(texto || "—")}</span>`;
}

function badgeAtivo(obj) {
    return ativo(obj)
        ? '<span class="badge badge--ok">Ativo</span>'
        : '<span class="badge badge--off">Inativo</span>';
}

/* ---------- Contratos de payload & Validações (alinhados aos DTOs) ---------- */

const corpoNovoContrato = (alunoId, planoId, tipoInicioContrato = "IMEDIATO") => ({
    alunoId,
    planoId,
    tipoInicioContrato,
});

const corpoAlterarSenha = (senhaAtual, novaSenha) => ({ senhaAtual, novaSenha });

const CAMPOS_PESSOA = (p = {}) => [
    { nome: "nome", rotulo: "Nome completo", tipo: "text", obrigatorio: true, maxlength: NOME_MAX, valor: p.nome },
    { nome: "email", rotulo: "E-mail", tipo: "email", obrigatorio: true, maxlength: EMAIL_MAX, valor: p.email },
    { nome: "dataNascimento", rotulo: "Data de nascimento", tipo: "date", obrigatorio: true, valor: p.dataNascimento },
];

function limparCpf(valor) {
    return String(valor || "").replace(/\D/g, "");
}

function senhaValida(senha) {
    return typeof senha === "string" && senha.length >= SENHA_MIN && senha.length <= SENHA_MAX;
}

function validarDadosCadastroPessoa(dados, opcoes = {}) {
    const { exigirSenha = false, confirmarSenha } = opcoes;
    if (!dados.nome) return "Informe o nome completo.";
    if (dados.nome.length > NOME_MAX) return `O nome deve ter no máximo ${NOME_MAX} caracteres.`;
    if (!/^\d{11}$/.test(limparCpf(dados.cpf))) return "Informe um CPF válido com 11 dígitos numéricos.";
    if (!dados.email || !REGEX_EMAIL.test(dados.email)) return "Informe um e-mail válido.";
    if (dados.email.length > EMAIL_MAX) return `O e-mail deve ter no máximo ${EMAIL_MAX} caracteres.`;
    if (!dados.dataNascimento) return "Informe a data de nascimento.";
    if (dados.dataNascimento >= dataHojeLocalIso()) return "A data de nascimento deve estar no passado.";
    if (exigirSenha) {
        if (!senhaValida(dados.senha)) return MSG_SENHA;
        if (confirmarSenha !== undefined && dados.senha !== confirmarSenha) {
            return "A confirmação não confere com a senha.";
        }
    }
    return null;
}

function validarDadosAtualizacaoPessoa(dados) {
    if (!dados.nome || dados.nome.length < NOME_MIN_ATUALIZACAO) {
        return `O nome deve ter no mínimo ${NOME_MIN_ATUALIZACAO} caracteres.`;
    }
    if (dados.nome.length > NOME_MAX) return `O nome deve ter no máximo ${NOME_MAX} caracteres.`;
    if (!dados.email || !REGEX_EMAIL.test(dados.email)) return "Informe um e-mail válido.";
    if (dados.email.length > EMAIL_MAX) return `O e-mail deve ter no máximo ${EMAIL_MAX} caracteres.`;
    if (!dados.dataNascimento) return "Informe a data de nascimento.";
    if (dados.dataNascimento >= dataHojeLocalIso()) return "A data de nascimento deve estar no passado.";
    return null;
}

/* ---------- Formulários ---------- */

function campoHtml(c, prefixoId = "m-") {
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

function campoSomenteLeituraHtml(id, rotulo, valor) {
    return `<div class="campo"><label for="dado-${esc(id)}">${esc(rotulo)}</label>
      <input id="dado-${esc(id)}" value="${esc(valor == null || valor === "" ? "—" : valor)}" disabled></div>`;
}

function lerForm(form) {
    const corpo = {};
    form.querySelectorAll("[name]").forEach((el) => {
        if (el.type === "checkbox") {
            corpo[el.name] = corpo[el.name] || [];
            if (el.checked) corpo[el.name].push(Number(el.value));
            return;
        }
        // Senha vai como digitada (o login também não faz trim).
        const v = el.type === "password" ? el.value : el.value.trim();
        if (v === "") corpo[el.name] = null;
        else corpo[el.name] = el.dataset.num ? Number(v) : v;
    });
    return corpo;
}

/* ---------- Modais ---------- */

function criarModalBase(conteudoHtml, larguraClass = "") {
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

function abrirModal(titulo, campos, aoEnviar, textoBotao = "Salvar") {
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
            /* erro já exibido no modal */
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

function abrirModalDetalhes(titulo, secoes) {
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

async function abrirDetalhesContrato(contratoId) {
    try {
        const [contrato, pagamentos] = await Promise.all([
            apiFetch(ROUTES.contratos.porId(contratoId)),
            apiFetch(ROUTES.pagamentos.porContrato(contratoId)),
        ]);
        const listaPagamentos = toList(pagamentos);
        abrirModalDetalhes(`Contrato #${contrato.id}`, [
            {
                subtitulo: "Dados do contrato",
                itens: [
                    { rotulo: "Aluno", valor: contrato.nomeAluno },
                    { rotulo: "Matrícula", valor: contrato.matricula },
                    { rotulo: "Plano", valor: contrato.nomePlano },
                    { rotulo: "Valor contratado", valor: moeda(contrato.valorContratado) },
                    { rotulo: "Início", valor: data(contrato.dataInicio) },
                    { rotulo: "Fim", valor: data(contrato.dataFim) },
                    { rotulo: "Situação", valor: contrato.statusContrato, badge: true },
                ],
            },
            {
                subtitulo: "Pagamentos do contrato",
                tabela: {
                    colunas: ["Data", "Valor", "Forma", "Situação"],
                    linhas: listaPagamentos.map((p) => [
                        data(p.dataPagamento),
                        moeda(p.valorPagamento),
                        formatarFormaPagamento(p.formaPagamento),
                        { badge: "REGISTRADO" },
                    ]),
                    vazio: "Nenhum pagamento registrado neste contrato.",
                },
            },
        ]);
    } catch {
        /* erro exibido pelo apiFetch */
    }
}

async function abrirDetalhesPlano(planoId) {
    try {
        const plano = await apiFetch(ROUTES.planos.porId(planoId));
        const modalidades = Array.isArray(plano.modalidades) ? plano.modalidades : [];
        abrirModalDetalhes(plano.nome || `Plano #${plano.id}`, [
            {
                subtitulo: "Informações do plano",
                itens: [
                    { rotulo: "Valor mensal", valor: moeda(plano.valorMensal) },
                    { rotulo: "Duração", valor: plano.duracaoMeses ? `${plano.duracaoMeses} meses` : "—" },
                    { rotulo: "Situação", valor: ativo(plano) ? "Ativo" : "Inativo", badge: true },
                ],
            },
            {
                subtitulo: "Modalidades incluídas",
                tabela: {
                    colunas: ["Modalidade", "Descrição", "Situação"],
                    linhas: modalidades.map((m) => [
                        m.nome,
                        m.descricao,
                        { badge: ativo(m) ? "Ativo" : "Inativo" },
                    ]),
                    vazio: "Nenhuma modalidade vinculada a este plano.",
                },
            },
        ]);
    } catch {
        /* erro exibido pelo apiFetch */
    }
}

/* ---------- Navegação, Saudação e Senha compartilhadas ---------- */

function configurarAbas(aoAbrir) {
    function abrirAba(nome) {
        document.querySelectorAll(".aba").forEach((b) =>
            b.setAttribute("aria-selected", String(b.dataset.aba === nome))
        );
        document.querySelectorAll('[role="tabpanel"]').forEach((p) => {
            p.hidden = p.id !== `aba-${nome}`;
        });
        if (aoAbrir) aoAbrir(nome);
    }

    document.querySelectorAll(".aba").forEach((b) =>
        b.addEventListener("click", () => abrirAba(b.dataset.aba))
    );
    return abrirAba;
}

function carregarSaudacao(rota, fallback) {
    apiFetch(rota, { silencioso: true })
        .then((pessoa) => {
            if (pessoa && pessoa.nome) {
                $("saudacao").textContent = `Olá, ${pessoa.nome.split(" ")[0]}`;
            }
        })
        .catch(() => {
            if (fallback) $("saudacao").textContent = fallback;
        });
}

function configurarAlterarSenha() {
    $("form-senha").addEventListener("submit", async (e) => {
        e.preventDefault();
        const erro = $("erro-senha");
        clearError(erro);

        const atual = $("senha-atual").value;
        const nova = $("senha-nova").value;
        const confirma = $("senha-confirma").value;

        if (!atual || !nova) return showError("Preencha a senha atual e a nova senha.", erro);
        if (!senhaValida(nova)) return showError(MSG_SENHA, erro);
        if (nova !== confirma) return showError("A confirmação não confere com a nova senha.", erro);

        const btn = e.target.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await apiFetch(ROUTES.auth.senha, {
                method: "PUT",
                body: corpoAlterarSenha(atual, nova),
                alvoErro: erro,
            });
            showToast("Senha alterada com sucesso.", "ok");
            e.target.reset();
        } catch {
            /* erro exibido no card */
        } finally {
            btn.disabled = false;
        }
    });
}

function configurarMeusDados({ rota, camposSomenteLeitura }) {
    let perfilCarregado = null;

    async function carregarDados() {
        const alvo = $("campos-dados");
        alvo.innerHTML = '<p class="vazio">Carregando…</p>';
        try {
            const perfil = await apiFetch(rota, { alvoErro: $("erro-dados") });
            perfilCarregado = perfil;
            if (perfil && perfil.nome) {
                $("saudacao").textContent = `Olá, ${perfil.nome.split(" ")[0]}`;
            }
            const editaveis = CAMPOS_PESSOA(perfil).map((c) => campoHtml(c, "dado-")).join("");
            const extras = camposSomenteLeitura(perfil)
                .map(([id, rotulo, valor]) => campoSomenteLeituraHtml(id, rotulo, valor))
                .join("");
            alvo.innerHTML = editaveis + extras;
        } catch {
            alvo.innerHTML = "";
        }
    }

    $("form-dados").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!perfilCarregado) return;
        const erro = $("erro-dados");
        clearError(erro);

        const corpo = lerForm(e.target);
        const falha = validarDadosAtualizacaoPessoa(corpo);
        if (falha) {
            showError(falha, erro);
            return;
        }

        const btn = e.target.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await apiFetch(rota, { method: "PUT", body: corpo, alvoErro: erro });
            showToast("Dados atualizados.", "ok");
            carregarDados();
        } catch {
            /* erro exibido no card */
        } finally {
            btn.disabled = false;
        }
    });

    return carregarDados;
}
