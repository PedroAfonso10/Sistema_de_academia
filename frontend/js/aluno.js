(function () {
    const sessao = requireAuth(["ALUNO"]);
    if (!sessao) return;

    /* ---------- Contratos ---------- */
    let contratosCache = [];
    let contratoAberto = null;

    async function carregarContratos() {
        const tb = $("tb-contratos");
        tb.innerHTML = linhaVazia(5, "Carregando…");
        try {
            contratosCache = toList(await apiFetch(ROUTES.contratos.base));
            if (!contratosCache.length) {
                tb.innerHTML = linhaVazia(5, "Você ainda não tem contratos. Escolha um plano na aba Planos.");
                return;
            }
            tb.innerHTML = contratosCache
                .map((c) => {
                    const podeCancelar = c.statusContrato === "ATIVO";
                    return `<tr>
            <td>${esc(c.nomePlano || "—")}</td>
            <td>${data(c.dataInicio)}</td>
            <td>${data(c.dataFim)}</td>
            <td>${badgeSituacao(c.statusContrato)}</td>
            <td>
              <button class="btn btn--ghost btn--sm" data-acao="detalhes" data-id="${esc(c.id)}">Detalhes</button>
              <button class="btn btn--ghost btn--sm" data-acao="pagamentos" data-id="${esc(c.id)}">Pagamentos</button>
              ${podeCancelar ? `<button class="btn btn--danger btn--sm" data-acao="cancelar" data-id="${esc(c.id)}">Cancelar</button>` : ""}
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

        if (btn.dataset.acao === "detalhes") {
            abrirDetalhesContrato(id);
        } else if (btn.dataset.acao === "pagamentos") {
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
        (f) => `<option value="${esc(f)}">${esc(formatarFormaPagamento(f))}</option>`
    ).join("");

    async function abrirPagamentos(contratoId) {
        contratoAberto = String(contratoId);
        const contrato = contratosCache.find((c) => String(c.id) === contratoAberto);
        const contratoAtivo = Boolean(contrato && contrato.statusContrato === "ATIVO");

        $("card-pagamentos").hidden = false;
        $("form-pagamento").hidden = !contratoAtivo;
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
            <td>${data(p.dataPagamento)}</td>
            <td>${moeda(p.valorPagamento)}</td>
            <td>${esc(formatarFormaPagamento(p.formaPagamento))}</td>
            <td>${badgeSituacao("REGISTRADO")}</td>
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
        if (!contratoAberto) return;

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
            const lista = toList(await apiFetch(ROUTES.planos.base)).filter(ativo);
            if (!lista.length) {
                tb.innerHTML = linhaVazia(5, "Nenhum plano disponível no momento.");
                return;
            }
            tb.innerHTML = lista
                .map(
                    (p) => `<tr>
            <td><strong>${esc(p.nome)}</strong></td>
            <td>${esc(formatarModalidades(p))}</td>
            <td>${moeda(p.valorMensal)}</td>
            <td>${p.duracaoMeses ? `${esc(p.duracaoMeses)} meses` : "—"}</td>
            <td>
              <button class="btn btn--ghost btn--sm" data-detalhe-plano="${esc(p.id)}">Detalhes</button>
              <button class="btn btn--sm" data-plano="${esc(p.id)}">Contratar</button>
            </td>
          </tr>`
                )
                .join("");
        } catch {
            tb.innerHTML = linhaVazia(5, "Não foi possível carregar os planos.");
        }
    }

    $("tb-planos").addEventListener("click", async (e) => {
        const btnDetalhe = e.target.closest("button[data-detalhe-plano]");
        if (btnDetalhe) {
            abrirDetalhesPlano(btnDetalhe.dataset.detalhePlano);
            return;
        }
        const btn = e.target.closest("button[data-plano]");
        if (!btn) return;
        if (!confirm("Contratar este plano?")) return;

        btn.disabled = true;
        try {
            await apiFetch(ROUTES.contratos.base, {
                method: "POST",
                body: corpoNovoContrato(sessao.id, Number(btn.dataset.plano)),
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
            const lista = toList(await apiFetch(ROUTES.modalidades.base)).filter(ativo);
            tb.innerHTML = lista.length
                ? lista
                    .map((m) => `<tr><td><strong>${esc(m.nome)}</strong></td><td>${esc(m.descricao || "—")}</td></tr>`)
                    .join("")
                : linhaVazia(2, "Nenhuma modalidade disponível.");
        } catch {
            tb.innerHTML = linhaVazia(2, "Não foi possível carregar as modalidades.");
        }
    }

    /* ---------- Meus dados ---------- */
    const carregarDados = configurarMeusDados({
        rota: ROUTES.alunos.porId(sessao.id),
        camposSomenteLeitura: (perfil) => [
            ["cpf", "CPF", formatarCpf(perfil.cpf)],
            ["matricula", "Matrícula", perfil.matricula],
        ],
    });

    /* ---------- Abas & Início ---------- */
    const carregadores = {
        contratos: carregarContratos,
        planos: carregarPlanos,
        modalidades: carregarModalidades,
        dados: carregarDados,
        senha: () => {},
    };

    const abrirAba = configurarAbas((nome) => carregadores[nome]());
    $("btn-sair").addEventListener("click", logout);
    configurarAlterarSenha();

    abrirAba("contratos");
    carregarSaudacao(ROUTES.alunos.porId(sessao.id), "Aluno");
})();
