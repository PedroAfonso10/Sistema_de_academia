(function () {
    const sessao = requireAuth(["ALUNO"]);
    if (!sessao) return;

    /* ============================================================
     * AJUSTES DE CONTRATO COM O BACKEND
     * Os corpos abaixo são suposições: se o seu backend esperar
     * outros nomes de campo, altere somente estas funções.
     * ============================================================ */
    const corpoNovoContrato = (planoId) => ({ planoId });
    const corpoAlterarSenha = (atual, nova) => ({ senhaAtual: atual, novaSenha: nova });
    // Campos do perfil que NÃO aparecem no formulário "Meus dados"
    const CAMPOS_OCULTOS = ["id", "ativo", "papel", "senha", "criadoEm", "atualizadoEm", "dataCadastro", "pessoaId"];

    /* ---------- Utilitários ---------- */
    const $ = (id) => document.getElementById(id);

    function esc(valor) {
        const d = document.createElement("div");
        d.textContent = valor == null ? "" : String(valor);
        return d.innerHTML;
    }

    function pick(obj, chaves, padrao = "—") {
        for (const c of chaves) {
            if (obj && obj[c] !== undefined && obj[c] !== null && obj[c] !== "") return obj[c];
        }
        return padrao;
    }

    function toList(dados) {
        if (Array.isArray(dados)) return dados;
        if (dados && Array.isArray(dados.content)) return dados.content;
        return [];
    }

    function moeda(v) {
        const n = Number(v);
        return Number.isFinite(n) ? n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "—";
    }

    function data(v) {
        if (!v) return "—";
        const d = new Date(v.length === 10 ? v + "T00:00:00" : v);
        return isNaN(d) ? esc(v) : d.toLocaleDateString("pt-BR");
    }

    function linhaVazia(colunas, texto) {
        return `<tr><td class="vazio" colspan="${colunas}">${esc(texto)}</td></tr>`;
    }

    function badgeSituacao(texto) {
        const t = String(texto || "").toUpperCase();
        let classe = "badge--warn";
        if (["ATIVO", "ATIVA", "PAGO", "CONFIRMADO", "VIGENTE"].includes(t)) classe = "badge--ok";
        if (["CANCELADO", "CANCELADA", "INATIVO", "INATIVA", "VENCIDO"].includes(t)) classe = "badge--off";
        return `<span class="badge ${classe}">${esc(texto || "—")}</span>`;
    }

    function estaCancelado(c) {
        const s = String(pick(c, ["situacao", "status"], "")).toUpperCase();
        return s.startsWith("CANCEL");
    }

    /* ---------- Abas ---------- */
    const carregadas = {};
    const carregadores = {
        contratos: carregarContratos,
        planos: carregarPlanos,
        modalidades: carregarModalidades,
        dados: carregarDados,
        senha: () => {},
    };

    function abrirAba(nome) {
        document.querySelectorAll(".aba").forEach((b) =>
            b.setAttribute("aria-selected", String(b.dataset.aba === nome))
        );
        document.querySelectorAll('[role="tabpanel"]').forEach((p) => (p.hidden = p.id !== `aba-${nome}`));
        carregadores[nome]();
    }

    document.querySelectorAll(".aba").forEach((b) =>
        b.addEventListener("click", () => abrirAba(b.dataset.aba))
    );

    $("btn-sair").addEventListener("click", logout);

    /* ---------- Contratos ---------- */
    let contratoAberto = null;

    async function carregarContratos() {
        const tb = $("tb-contratos");
        tb.innerHTML = linhaVazia(5, "Carregando…");
        try {
            const lista = toList(await apiFetch(ROUTES.contratos.base));
            if (!lista.length) {
                tb.innerHTML = linhaVazia(5, "Você ainda não tem contratos. Escolha um plano na aba Planos.");
                return;
            }
            tb.innerHTML = lista
                .map((c) => {
                    const cancelado = estaCancelado(c);
                    const plano = pick(c, ["planoNome", "nomePlano"], null) || (c.plano && c.plano.nome) || `Plano ${pick(c, ["planoId"], "")}`;
                    return `<tr>
            <td>${esc(plano)}</td>
            <td>${data(pick(c, ["dataInicio", "inicio"], ""))}</td>
            <td>${data(pick(c, ["dataFim", "fim", "dataTermino"], ""))}</td>
            <td>${badgeSituacao(pick(c, ["situacao", "status"], ""))}</td>
            <td>
              <button class="btn btn--ghost btn--sm" data-acao="pagamentos" data-id="${esc(c.id)}">Pagamentos</button>
              ${cancelado ? "" : `<button class="btn btn--danger btn--sm" data-acao="cancelar" data-id="${esc(c.id)}">Cancelar</button>`}
            </td>
          </tr>`;
                })
                .join("");
        } catch {
            tb.innerHTML = linhaVazia(5, "Não foi possível carregar os contratos.");
        }
    }

    $("tb-contratos").addEventListener("click", async (e) => {
        const btn = e.target.closest("button[data-acao]");
        if (!btn) return;
        const id = btn.dataset.id;

        if (btn.dataset.acao === "pagamentos") {
            abrirPagamentos(id);
        } else if (btn.dataset.acao === "cancelar") {
            if (!confirm("Cancelar este contrato? Essa ação não pode ser desfeita.")) return;
            btn.disabled = true;
            try {
                await apiFetch(ROUTES.contratos.cancelar(id), { method: "PATCH" });
                showToast("Contrato cancelado.", "ok");
                if (contratoAberto === id) fecharPagamentos();
                carregarContratos();
            } catch {
                btn.disabled = false;
            }
        }
    });

    /* ---------- Pagamentos ---------- */
    $("forma-pagamento").innerHTML = FORMAS_PAGAMENTO.map(
        (f) => `<option value="${f}">${f.charAt(0) + f.slice(1).toLowerCase()}</option>`
    ).join("");

    async function abrirPagamentos(contratoId) {
        contratoAberto = String(contratoId);
        $("card-pagamentos").hidden = false;
        $("titulo-pagamentos").textContent = `Pagamentos do contrato #${contratoId}`;
        $("card-pagamentos").scrollIntoView({ behavior: "smooth", block: "start" });
        await carregarPagamentos();
    }

    function fecharPagamentos() {
        contratoAberto = null;
        $("card-pagamentos").hidden = true;
    }

    async function carregarPagamentos() {
        const tb = $("tb-pagamentos");
        tb.innerHTML = linhaVazia(4, "Carregando…");
        try {
            const lista = toList(await apiFetch(ROUTES.pagamentos.porContrato(contratoAberto)));
            if (!lista.length) {
                tb.innerHTML = linhaVazia(4, "Nenhum pagamento registrado neste contrato.");
                return;
            }
            tb.innerHTML = lista
                .map(
                    (p) => `<tr>
            <td>${data(pick(p, ["dataPagamento", "data", "criadoEm"], ""))}</td>
            <td>${moeda(pick(p, ["valor", "valorPago"], null))}</td>
            <td>${esc(pick(p, ["formaPagamento", "forma"]))}</td>
            <td>${badgeSituacao(pick(p, ["situacao", "status"], "REGISTRADO"))}</td>
          </tr>`
                )
                .join("");
        } catch {
            tb.innerHTML = linhaVazia(4, "Não foi possível carregar os pagamentos.");
        }
    }

    $("btn-fechar-pagamentos").addEventListener("click", fecharPagamentos);

    $("form-pagamento").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await apiFetch(ROUTES.pagamentos.base, {
                method: "POST",
                body: {
                    contratoId: Number(contratoAberto),
                    formaPagamento: $("forma-pagamento").value,
                },
            });
            showToast("Pagamento registrado.", "ok");
            carregarPagamentos();
        } catch {
            /* erro exibido pelo apiFetch */
        } finally {
            btn.disabled = false;
        }
    });

    /* ---------- Planos ---------- */
    async function carregarPlanos() {
        const tb = $("tb-planos");
        tb.innerHTML = linhaVazia(5, "Carregando…");
        try {
            const lista = toList(await apiFetch(ROUTES.planos.base));
            const ativos = lista.filter((p) => p.ativo !== false);
            if (!ativos.length) {
                tb.innerHTML = linhaVazia(5, "Nenhum plano disponível no momento.");
                return;
            }
            tb.innerHTML = ativos
                .map(
                    (p) => `<tr>
            <td><strong>${esc(pick(p, ["nome", "titulo"]))}</strong></td>
            <td>${esc(pick(p, ["descricao"]))}</td>
            <td>${moeda(pick(p, ["valor", "preco", "valorMensal"], null))}</td>
            <td>${esc(pick(p, ["duracaoMeses", "duracao", "meses"], "—"))}${pick(p, ["duracaoMeses", "meses"], null) ? " meses" : ""}</td>
            <td><button class="btn btn--sm" data-plano="${esc(p.id)}">Contratar</button></td>
          </tr>`
                )
                .join("");
        } catch {
            tb.innerHTML = linhaVazia(5, "Não foi possível carregar os planos.");
        }
    }

    $("tb-planos").addEventListener("click", async (e) => {
        const btn = e.target.closest("button[data-plano]");
        if (!btn) return;
        if (!confirm("Contratar este plano?")) return;
        btn.disabled = true;
        try {
            await apiFetch(ROUTES.contratos.base, {
                method: "POST",
                body: corpoNovoContrato(Number(btn.dataset.plano)),
            });
            showToast("Contrato criado. Registre o pagamento na aba Meus contratos.", "ok");
            abrirAba("contratos");
        } catch {
            btn.disabled = false;
        }
    });

    /* ---------- Modalidades ---------- */
    async function carregarModalidades() {
        const tb = $("tb-modalidades");
        tb.innerHTML = linhaVazia(2, "Carregando…");
        try {
            const lista = toList(await apiFetch(ROUTES.modalidades.base)).filter((m) => m.ativo !== false);
            tb.innerHTML = lista.length
                ? lista
                    .map((m) => `<tr><td><strong>${esc(pick(m, ["nome"]))}</strong></td><td>${esc(pick(m, ["descricao"]))}</td></tr>`)
                    .join("")
                : linhaVazia(2, "Nenhuma modalidade disponível.");
        } catch {
            tb.innerHTML = linhaVazia(2, "Não foi possível carregar as modalidades.");
        }
    }

    /* ---------- Meus dados ---------- */
    let perfil = null;

    function rotulo(chave) {
        const s = chave.replace(/([A-Z])/g, " $1").toLowerCase();
        return s.charAt(0).toUpperCase() + s.slice(1);
    }

    async function carregarDados() {
        const alvo = $("campos-dados");
        alvo.innerHTML = '<p class="vazio">Carregando…</p>';
        try {
            perfil = await apiFetch(ROUTES.alunos.porId(sessao.id), { alvoErro: $("erro-dados") });
            const campos = Object.keys(perfil).filter(
                (k) => !CAMPOS_OCULTOS.includes(k) && (perfil[k] === null || typeof perfil[k] !== "object")
            );
            $("saudacao").textContent = perfil.nome ? `Olá, ${perfil.nome.split(" ")[0]}` : "Aluno";
            alvo.innerHTML = campos
                .map((k) => {
                    const tipo = /email/i.test(k) ? "email" : /^data|nascimento/i.test(k) ? "date" : "text";
                    const valor = perfil[k] == null ? "" : String(perfil[k]).slice(0, tipo === "date" ? 10 : undefined);
                    return `<div class="campo"><label for="dado-${esc(k)}">${esc(rotulo(k))}</label>
                  <input id="dado-${esc(k)}" name="${esc(k)}" type="${tipo}" value="${esc(valor)}"></div>`;
                })
                .join("");
        } catch {
            alvo.innerHTML = "";
        }
    }

    $("form-dados").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!perfil) return;
        clearError($("erro-dados"));
        const corpo = {};
        e.target.querySelectorAll("input[name]").forEach((i) => {
            corpo[i.name] = i.value.trim() === "" ? null : i.value.trim();
        });
        const btn = e.target.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await apiFetch(ROUTES.alunos.porId(sessao.id), { method: "PUT", body: corpo, alvoErro: $("erro-dados") });
            showToast("Dados atualizados.", "ok");
            carregarDados();
        } catch {
            /* erro exibido no card */
        } finally {
            btn.disabled = false;
        }
    });

    /* ---------- Senha ---------- */
    $("form-senha").addEventListener("submit", async (e) => {
        e.preventDefault();
        const erro = $("erro-senha");
        clearError(erro);
        const atual = $("senha-atual").value;
        const nova = $("senha-nova").value;
        const confirma = $("senha-confirma").value;

        if (!atual || !nova) return showError("Preencha a senha atual e a nova senha.", erro);
        if (nova !== confirma) return showError("A confirmação não confere com a nova senha.", erro);

        const btn = e.target.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await apiFetch(ROUTES.auth.senha, { method: "PUT", body: corpoAlterarSenha(atual, nova), alvoErro: erro });
            showToast("Senha alterada com sucesso.", "ok");
            e.target.reset();
        } catch {
            /* erro exibido no card */
        } finally {
            btn.disabled = false;
        }
    });

    /* ---------- Início ---------- */
    abrirAba("contratos");
    // Preenche a saudação sem esperar a aba "Meus dados"
    apiFetch(ROUTES.alunos.porId(sessao.id), { silencioso: true })
        .then((a) => { if (a && a.nome) $("saudacao").textContent = `Olá, ${a.nome.split(" ")[0]}`; })
        .catch(() => {});
})();
