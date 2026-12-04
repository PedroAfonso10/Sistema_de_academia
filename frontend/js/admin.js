(function () {
    const sessao = requireAuth(["ADMIN"]);
    if (!sessao) return;

    /* ============================================================
     * CONTRATO COM O BACKEND (conforme os DTOs)
     * ============================================================ */
    const CAMPOS_NOVA_PESSOA = [
        { nome: "nome", rotulo: "Nome completo", tipo: "text", obrigatorio: true },
        { nome: "email", rotulo: "E-mail", tipo: "email", obrigatorio: true },
        { nome: "cpf", rotulo: "CPF", tipo: "text", obrigatorio: true },
        { nome: "dataNascimento", rotulo: "Data de nascimento", tipo: "date", obrigatorio: true },
        { nome: "senha", rotulo: "Senha inicial", tipo: "password", obrigatorio: true },
    ];
    // FuncionarioRequestDTO exige também o perfil.
    const CAMPOS_NOVO_FUNCIONARIO = [
        ...CAMPOS_NOVA_PESSOA,
        { nome: "perfil", rotulo: "Perfil", tipo: "select", obrigatorio: true,
            opcoes: [{ valor: "FUNCIONARIO", rotulo: "Funcionário" }, { valor: "ADMIN", rotulo: "Administrador" }] },
    ];
    // PessoaAtualizarRequestDTO: só estes três campos são alteráveis.
    const CAMPOS_PESSOA = (p) => [
        { nome: "nome", rotulo: "Nome completo", tipo: "text", valor: p.nome },
        { nome: "email", rotulo: "E-mail", tipo: "email", valor: p.email },
        { nome: "dataNascimento", rotulo: "Data de nascimento", tipo: "date", valor: p.dataNascimento },
    ];
    const CAMPOS_MODALIDADE = (m = {}) => [
        { nome: "nome", rotulo: "Nome", tipo: "text", obrigatorio: true, valor: m.nome },
        { nome: "descricao", rotulo: "Descrição", tipo: "text", obrigatorio: true, valor: m.descricao },
    ];
    // PlanoRequestDTO: nome, valorMensal, duracaoMeses, modalidadeIds (não há "descricao").
    const CAMPOS_PLANO = async (p = {}) => {
        const vinculadas = (p.modalidades || []).map((m) => m.id);
        // Inativas só aparecem se já estiverem no plano (o backend permite mantê-las).
        const modalidades = toList(await apiFetch(ROUTES.modalidades.base))
            .filter((m) => m.ativo || vinculadas.includes(m.id));
        return [
            { nome: "nome", rotulo: "Nome", tipo: "text", obrigatorio: true, valor: p.nome },
            { nome: "valorMensal", rotulo: "Valor mensal (R$)", tipo: "number", step: "0.01", obrigatorio: true, valor: p.valorMensal },
            { nome: "duracaoMeses", rotulo: "Duração (meses)", tipo: "number", step: "1", obrigatorio: true, valor: p.duracaoMeses },
            { nome: "modalidadeIds", rotulo: "Modalidades", tipo: "checkboxes",
                opcoes: modalidades.map((m) => ({ valor: m.id, rotulo: m.ativo ? m.nome : `${m.nome} (inativa)`, marcado: vinculadas.includes(m.id) })) },
        ];
    };
    // PUT /auth/contas/{pessoaId}: CriarContaRequestDTO só tem "senha".
    const CAMPOS_CONTA = [
        { nome: "senha", rotulo: "Nova senha", tipo: "password", obrigatorio: true },
    ];
    const senhaValida = (s) => !!s && s.length >= 6 && s.length <= 72;
    const MSG_SENHA = "A senha deve ter entre 6 e 72 caracteres.";
    const corpoNovoContrato = (alunoId, planoId) => ({ alunoId, planoId });
    const corpoAlterarSenha = (atual, nova) => ({ senhaAtual: atual, novaSenha: nova });

    /* ---------- Utilitários ---------- */
    function $(id) { return document.getElementById(id); }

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
        const d = new Date(String(v).length === 10 ? v + "T00:00:00" : v);
        return isNaN(d) ? esc(v) : d.toLocaleDateString("pt-BR");
    }

    function ativo(obj) {
        if (obj.ativo !== undefined) return obj.ativo !== false;
        const s = String(pick(obj, ["situacao", "status"], "ATIVO")).toUpperCase();
        return !(s.startsWith("INATIV") || s.startsWith("CANCEL"));
    }

    function badgeAtivo(obj) {
        return ativo(obj) ? '<span class="badge badge--ok">Ativo</span>' : '<span class="badge badge--off">Inativo</span>';
    }

    function badgeSituacao(texto) {
        const t = String(texto || "").toUpperCase();
        let classe = "badge--warn";
        if (["ATIVO", "ATIVA", "PAGO", "CONFIRMADO", "VIGENTE"].includes(t)) classe = "badge--ok";
        if (t.startsWith("CANCEL") || t.startsWith("INATIV") || t === "VENCIDO") classe = "badge--off";
        return `<span class="badge ${classe}">${esc(texto || "—")}</span>`;
    }

    function nomeDe(entidade, prefixo, ...chaves) {
        const v = pick(entidade, chaves, null);
        if (v) return v;
        const inner = entidade[prefixo];
        if (inner && typeof inner === "object" && inner.nome) return inner.nome;
        const id = pick(entidade, [`${prefixo}Id`], "");
        return id ? `${prefixo} #${id}` : "—";
    }

    /* ---------- Formulários e modal ---------- */
    function campoHtml(c) {
        const id = `m-${esc(c.nome)}`;
        if (c.tipo === "checkboxes") {
            const itens = (c.opcoes || [])
                .map((o) => `<label style="display:flex;gap:8px;align-items:center;font-weight:500">
          <input type="checkbox" name="${esc(c.nome)}" value="${esc(o.valor)}" style="width:auto" ${o.marcado ? "checked" : ""}> ${esc(o.rotulo)}</label>`)
                .join("");
            return `<div class="campo" role="group" aria-label="${esc(c.rotulo)}"><span style="font-weight:600;font-size:.95rem">${esc(c.rotulo)}</span>
        ${itens || "<small>Cadastre uma modalidade ativa primeiro.</small>"}</div>`;
        }
        if (c.tipo === "select") {
            const ops = (c.opcoes || [])
                .map((o) => `<option value="${esc(o.valor)}">${esc(o.rotulo)}</option>`)
                .join("");
            return `<div class="campo"><label for="${id}">${esc(c.rotulo)}</label>
        <select id="${id}" name="${esc(c.nome)}" ${c.numero ? 'data-num="1"' : ""} ${c.obrigatorio ? "required" : ""}>${ops}</select></div>`;
        }
        const num = c.tipo === "number" ? 'data-num="1"' : "";
        const step = c.step ? `step="${esc(c.step)}"` : "";
        return `<div class="campo"><label for="${id}">${esc(c.rotulo)}</label>
      <input id="${id}" name="${esc(c.nome)}" type="${esc(c.tipo || "text")}" ${step} ${num}
        value="${esc(c.valor == null ? "" : c.valor)}" ${c.obrigatorio ? "required" : ""}></div>`;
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

    function abrirModal(titulo, campos, aoEnviar, textoBotao = "Salvar") {
        const fundo = document.createElement("div");
        fundo.className = "modal-fundo";
        fundo.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
        <h2>${esc(titulo)}</h2>
        <div class="alerta" role="alert" hidden></div>
        <form novalidate>
          <div class="grid-form">${campos.map(campoHtml).join("")}</div>
          <div class="modal__acoes">
            <button type="button" class="btn btn--ghost" data-fechar>Cancelar</button>
            <button type="submit" class="btn">${esc(textoBotao)}</button>
          </div>
        </form>
      </div>`;
        document.body.appendChild(fundo);

        const form = fundo.querySelector("form");
        const erro = fundo.querySelector(".alerta");
        const fechar = () => fundo.remove();
        fundo.querySelector("[data-fechar]").addEventListener("click", fechar);
        fundo.addEventListener("mousedown", (e) => { if (e.target === fundo) fechar(); });
        fundo.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });

        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            clearError(erro);
            // O form usa novalidate: confere obrigatórios/formato antes de chamar a API.
            const invalido = form.querySelector("input:invalid, select:invalid");
            if (invalido) {
                showError(`Preencha corretamente o campo "${invalido.labels[0].textContent}".`, erro);
                return;
            }
            const corpo = lerForm(form);
            if (form.querySelector("[name=modalidadeIds]") && !corpo.modalidadeIds.length) {
                showError("Selecione ao menos uma modalidade.", erro);
                return;
            }
            if (form.querySelector("[name=senha]") && !senhaValida(corpo.senha)) {
                showError(MSG_SENHA, erro);
                return;
            }
            if (corpo.cpf) corpo.cpf = corpo.cpf.replace(/\D/g, "");
            const btn = form.querySelector("button[type=submit]");
            btn.disabled = true;
            try {
                await aoEnviar(corpo, erro);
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

    /* ============================================================
     * Gerenciador genérico de tabela (listar, criar, editar, ativar/desativar)
     * ============================================================ */
    function criarGerenciador(cfg) {
        const raiz = $(`aba-${cfg.aba}`);
        let cache = [];
        const colunas = cfg.colunas.length + 1;

        raiz.innerHTML = `
      <div class="card">
        <div class="card__cabecalho">
          <h2>${esc(cfg.titulo)}</h2>
          <div class="topbar__acoes">
            ${cfg.comInativos ? `<label style="display:flex;gap:8px;align-items:center;font-weight:600">
              <input type="checkbox" data-inativos style="width:auto"> Mostrar inativos</label>` : ""}
            ${cfg.criar ? `<button class="btn btn--sm" data-novo type="button">${esc(cfg.criar.botao)}</button>` : ""}
          </div>
        </div>
        ${cfg.busca ? `<div class="campo"><input type="search" data-busca placeholder="Filtrar…" aria-label="Filtrar ${esc(cfg.titulo)}"></div>` : ""}
        <div class="tabela-wrap"><table>
          <thead><tr>${cfg.colunas.map((c) => `<th>${esc(c.rotulo)}</th>`).join("")}<th>Ações</th></tr></thead>
          <tbody></tbody>
        </table></div>
      </div>`;

        const tb = raiz.querySelector("tbody");
        const chkInativos = raiz.querySelector("[data-inativos]");
        const busca = raiz.querySelector("[data-busca]");

        const linhaVazia = (txt) => `<tr><td class="vazio" colspan="${colunas}">${esc(txt)}</td></tr>`;

        function render() {
            const termo = busca ? busca.value.trim().toLowerCase() : "";
            const lista = cache.filter(
                (o) => !termo || cfg.busca.some((k) => String(o[k] || "").toLowerCase().includes(termo))
            );
            if (!lista.length) {
                tb.innerHTML = linhaVazia(termo ? "Nada encontrado para esse filtro." : cfg.vazio);
                return;
            }
            tb.innerHTML = lista
                .map((o) => {
                    const botoes = [];
                    if (cfg.editar) botoes.push(`<button class="btn btn--ghost btn--sm" data-acao="editar" data-id="${esc(o.id)}">Editar</button>`);
                    (cfg.extras || []).forEach((x) => {
                        if (!x.visivel || x.visivel(o)) botoes.push(`<button class="btn btn--ghost btn--sm" data-acao="${esc(x.acao)}" data-id="${esc(o.id)}">${esc(x.rotulo)}</button>`);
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
            tb.innerHTML = linhaVazia("Carregando…");
            try {
                cache = toList(await apiFetch(cfg.listar(chkInativos ? chkInativos.checked : false)));
                render();
            } catch {
                tb.innerHTML = linhaVazia("Não foi possível carregar os dados.");
            }
        }

        if (chkInativos) chkInativos.addEventListener("change", carregar);
        if (busca) busca.addEventListener("input", render);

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
                    // Aluno: a senha não faz parte do cadastro, vai depois em /auth/contas/{id}.
                    const { senha, ...semSenha } = corpo;
                    const envio = cfg.criar.contaSeparada ? semSenha : corpo;
                    const criado = await apiFetch(cfg.criar.rota, {
                        method: "POST",
                        body: cfg.criar.corpo ? cfg.criar.corpo(envio) : envio,
                        alvoErro: erro,
                    });
                    let aviso = null;
                    if (cfg.criar.contaSeparada) {
                        try {
                            await apiFetch(ROUTES.auth.conta(criado.id), { method: "PUT", body: { senha }, silencioso: true });
                        } catch (e) {
                            // O registro já existe: não reenviar o cadastro (daria CPF duplicado).
                            aviso = `Cadastrado, mas a senha não foi salva: ${e.message} Use "Conta de acesso".`;
                        }
                    }
                    showToast(aviso || cfg.criar.sucesso, aviso ? "erro" : "ok");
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
                    obj = await apiFetch(cfg.editar.rota(id));
                    campos = await cfg.editar.campos(obj);
                } catch { return; }
                abrirModal(`Editar ${obj.nome || ""}`.trim(), campos, async (corpo, erro) => {
                    await apiFetch(cfg.editar.rota(id), { method: cfg.editar.metodo, body: corpo, alvoErro: erro });
                    showToast("Alterações salvas.", "ok");
                    carregar();
                });
            } else if (acao === "ativar" || acao === "desativar") {
                if (acao === "desativar" && !confirm("Desativar este registro?")) return;
                btn.disabled = true;
                try {
                    await apiFetch(acao === "ativar" ? cfg.alternar.ativar(id) : cfg.alternar.desativar(id), { method: "PATCH" });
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

        return { carregar };
    }

    /* ---------- Conta de acesso (PUT /auth/contas/{pessoaId}) ---------- */
    function acaoConta() {
        return {
            acao: "conta",
            rotulo: "Conta de acesso",
            visivel: ativo, // o backend recusa (422) criar conta para pessoa inativa
            executar: async (o) => {
                abrirModal(`Conta de acesso — ${o.nome || "#" + o.id}`, CAMPOS_CONTA, async (corpo, erro) => {
                    await apiFetch(ROUTES.auth.conta(o.id), { method: "PUT", body: corpo, alvoErro: erro });
                    showToast("Conta atualizada.", "ok");
                });
            },
        };
    }

    /* ============================================================
     * Definições de cada aba
     * ============================================================ */
    const gerenciadores = {};

    gerenciadores.funcionarios = criarGerenciador({
        aba: "funcionarios",
        titulo: "Funcionários",
        vazio: "Nenhum funcionário cadastrado.",
        comInativos: true,
        busca: ["nome", "email", "perfil"],
        listar: (inativos) => (inativos ? ROUTES.funcionarios.todos : ROUTES.funcionarios.listar),
        colunas: [
            { rotulo: "Nome", render: (o) => `<strong>${esc(pick(o, ["nome"]))}</strong>` },
            { rotulo: "E-mail", render: (o) => esc(pick(o, ["email"])) },
            { rotulo: "Perfil", render: (o) => esc(pick(o, ["perfil"])) },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: { botao: "Cadastrar funcionário", rota: ROUTES.funcionarios.cadastros, campos: CAMPOS_NOVO_FUNCIONARIO, sucesso: "Funcionário cadastrado." },
        editar: { rota: ROUTES.funcionarios.porId, metodo: "PUT", campos: CAMPOS_PESSOA },
        alternar: {
            ativar: ROUTES.funcionarios.reativar,
            desativar: ROUTES.funcionarios.desativar,
            protegido: (o) => o.id === sessao.id, // não permite desativar a si mesmo
        },
        extras: [acaoConta()],
    });

    gerenciadores.alunos = criarGerenciador({
        aba: "alunos",
        titulo: "Alunos",
        vazio: "Nenhum aluno cadastrado.",
        comInativos: true,
        busca: ["nome", "email", "cpf"],
        listar: (inativos) => (inativos ? ROUTES.alunos.todos : ROUTES.alunos.listar),
        colunas: [
            { rotulo: "Nome", render: (o) => `<strong>${esc(pick(o, ["nome"]))}</strong>` },
            { rotulo: "E-mail", render: (o) => esc(pick(o, ["email"])) },
            { rotulo: "Matrícula", render: (o) => esc(pick(o, ["matricula"])) },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: { botao: "Cadastrar aluno", rota: ROUTES.alunos.cadastros, campos: CAMPOS_NOVA_PESSOA, sucesso: "Aluno cadastrado.", contaSeparada: true },
        editar: { rota: ROUTES.alunos.porId, metodo: "PUT", campos: CAMPOS_PESSOA },
        alternar: { ativar: ROUTES.alunos.reativar, desativar: ROUTES.alunos.desativar },
        extras: [acaoConta()],
    });

    gerenciadores.modalidades = criarGerenciador({
        aba: "modalidades",
        titulo: "Modalidades",
        vazio: "Nenhuma modalidade cadastrada.",
        busca: ["nome", "descricao"],
        listar: () => ROUTES.modalidades.base,
        colunas: [
            { rotulo: "Nome", render: (o) => `<strong>${esc(pick(o, ["nome"]))}</strong>` },
            { rotulo: "Descrição", render: (o) => esc(pick(o, ["descricao"])) },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: { botao: "Nova modalidade", rota: ROUTES.modalidades.base, campos: CAMPOS_MODALIDADE(), sucesso: "Modalidade criada." },
        editar: { rota: ROUTES.modalidades.porId, metodo: "PATCH", campos: CAMPOS_MODALIDADE },
        alternar: { ativar: ROUTES.modalidades.ativar, desativar: ROUTES.modalidades.desativar },
    });

    gerenciadores.planos = criarGerenciador({
        aba: "planos",
        titulo: "Planos",
        vazio: "Nenhum plano cadastrado.",
        busca: ["nome"],
        listar: () => ROUTES.planos.base,
        colunas: [
            { rotulo: "Nome", render: (o) => `<strong>${esc(pick(o, ["nome", "titulo"]))}</strong>` },
            { rotulo: "Modalidades", render: (o) => esc((o.modalidades || []).map((m) => m.nome).join(", ") || "—") },
            { rotulo: "Valor", render: (o) => moeda(o.valorMensal) },
            { rotulo: "Duração", render: (o) => { const m = pick(o, ["duracaoMeses", "meses"], null); return m ? `${esc(m)} meses` : "—"; } },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: { botao: "Novo plano", rota: ROUTES.planos.base, campos: CAMPOS_PLANO, sucesso: "Plano criado." },
        editar: { rota: ROUTES.planos.porId, metodo: "PATCH", campos: CAMPOS_PLANO },
        alternar: { ativar: ROUTES.planos.ativar, desativar: ROUTES.planos.desativar },
    });

    gerenciadores.contratos = criarGerenciador({
        aba: "contratos",
        titulo: "Contratos",
        vazio: "Nenhum contrato registrado.",
        listar: () => ROUTES.contratos.base,
        colunas: [
            { rotulo: "#", render: (o) => esc(o.id) },
            { rotulo: "Aluno", render: (o) => esc(nomeDe(o, "aluno", "alunoNome", "nomeAluno")) },
            { rotulo: "Plano", render: (o) => esc(nomeDe(o, "plano", "planoNome", "nomePlano")) },
            { rotulo: "Início", render: (o) => data(pick(o, ["dataInicio", "inicio"], "")) },
            { rotulo: "Fim", render: (o) => data(pick(o, ["dataFim", "fim", "dataTermino"], "")) },
            { rotulo: "Situação", render: (o) => badgeSituacao(o.statusContrato) },
        ],
        criar: {
            botao: "Novo contrato",
            sucesso: "Contrato criado.",
            rota: ROUTES.contratos.base,
            corpo: (c) => corpoNovoContrato(c.alunoId, c.planoId),
            campos: async () => {
                const [alunos, planos] = await Promise.all([
                    apiFetch(ROUTES.alunos.listar).then(toList),
                    apiFetch(ROUTES.planos.base).then(toList),
                ]);
                const planosAtivos = planos.filter(ativo);
                if (!alunos.length || !planosAtivos.length) {
                    showToast("É preciso ter ao menos um aluno e um plano ativo.", "erro");
                    return null;
                }
                return [
                    { nome: "alunoId", rotulo: "Aluno", tipo: "select", numero: true, obrigatorio: true,
                        opcoes: alunos.map((a) => ({ valor: a.id, rotulo: a.nome || `Aluno #${a.id}` })) },
                    { nome: "planoId", rotulo: "Plano", tipo: "select", numero: true, obrigatorio: true,
                        opcoes: planosAtivos.map((p) => ({ valor: p.id, rotulo: `${p.nome || "Plano #" + p.id} — ${moeda(pick(p, ["valor", "preco", "valorMensal"], null))}` })) },
                ];
            },
        },
        extras: [{
            acao: "cancelar",
            rotulo: "Cancelar",
            visivel: (o) => o.statusContrato === "ATIVO",
            executar: async (o, recarregar, btn) => {
                if (!confirm(`Cancelar o contrato #${o.id}? Essa ação não pode ser desfeita.`)) return;
                btn.disabled = true;
                try {
                    await apiFetch(ROUTES.contratos.cancelar(o.id), { method: "PATCH" });
                    showToast("Contrato cancelado.", "ok");
                    recarregar();
                } catch {
                    btn.disabled = false;
                }
            },
        }],
    });

    gerenciadores.pagamentos = criarGerenciador({
        aba: "pagamentos",
        titulo: "Pagamentos",
        vazio: "Nenhum pagamento registrado.",
        listar: () => ROUTES.pagamentos.base,
        colunas: [
            { rotulo: "Contrato", render: (o) => esc(pick(o, ["contratoId"], o.contrato && o.contrato.id)) },
            { rotulo: "Data", render: (o) => data(pick(o, ["dataPagamento", "data", "criadoEm"], "")) },
            { rotulo: "Valor", render: (o) => moeda(o.valorPagamento) },
            { rotulo: "Forma", render: (o) => esc(pick(o, ["formaPagamento", "forma"])) },
            { rotulo: "Situação", render: (o) => badgeSituacao(pick(o, ["situacao", "status"], "REGISTRADO")) },
        ],
        criar: {
            botao: "Registrar pagamento",
            sucesso: "Pagamento registrado.",
            rota: ROUTES.pagamentos.base,
            corpo: (c) => ({ contratoId: c.contratoId, formaPagamento: c.formaPagamento }),
            campos: [
                { nome: "contratoId", rotulo: "Número do contrato", tipo: "number", step: "1", obrigatorio: true },
                { nome: "formaPagamento", rotulo: "Forma de pagamento", tipo: "select", obrigatorio: true,
                    opcoes: FORMAS_PAGAMENTO.map((f) => ({ valor: f, rotulo: f.charAt(0) + f.slice(1).toLowerCase() })) },
            ],
        },
    });

    /* ---------- Abas ---------- */

    function abrirAba(nome) {
        document.querySelectorAll(".aba").forEach((b) =>
            b.setAttribute("aria-selected", String(b.dataset.aba === nome))
        );
        document.querySelectorAll('[role="tabpanel"]').forEach((p) => (p.hidden = p.id !== `aba-${nome}`));
        if (gerenciadores[nome]) gerenciadores[nome].carregar();
    }

    document.querySelectorAll(".aba").forEach((b) => b.addEventListener("click", () => abrirAba(b.dataset.aba)));
    $("btn-sair").addEventListener("click", logout);

    /* ---------- Minha senha ---------- */
    $("form-senha").addEventListener("submit", async (e) => {
        e.preventDefault();
        const erro = $("erro-senha");
        clearError(erro);
        const atual = $("senha-atual").value;
        const nova = $("senha-nova").value;
        if (!atual || !nova) return showError("Preencha a senha atual e a nova senha.", erro);
        if (!senhaValida(nova)) return showError(MSG_SENHA, erro);
        if (nova !== $("senha-confirma").value) return showError("A confirmação não confere com a nova senha.", erro);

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

    abrirAba("funcionarios");
})();
