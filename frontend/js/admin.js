(function () {
    const sessao = requireAuth(["ADMIN"]);
    if (!sessao) return;

    /* ============================================================
     * CONTRATO COM O BACKEND (conforme os DTOs)
     * ============================================================ */
    const CAMPOS_NOVA_PESSOA = [
        { nome: "nome", rotulo: "Nome completo", tipo: "text", obrigatorio: true, maxlength: NOME_MAX },
        { nome: "email", rotulo: "E-mail", tipo: "email", obrigatorio: true, maxlength: EMAIL_MAX },
        { nome: "cpf", rotulo: "CPF", tipo: "text", obrigatorio: true, placeholder: "000.000.000-00" },
        { nome: "dataNascimento", rotulo: "Data de nascimento", tipo: "date", obrigatorio: true },
        { nome: "senha", rotulo: "Senha inicial", tipo: "password", obrigatorio: true },
    ];
    // FuncionarioRequestDTO exige também o perfil.
    const CAMPOS_NOVO_FUNCIONARIO = [
        ...CAMPOS_NOVA_PESSOA,
        {
            nome: "perfil",
            rotulo: "Perfil",
            tipo: "select",
            obrigatorio: true,
            opcoes: [
                { valor: "FUNCIONARIO", rotulo: "Funcionário" },
                { valor: "ADMIN", rotulo: "Administrador" },
            ],
        },
    ];
    const CAMPOS_MODALIDADE = (m = {}) => [
        { nome: "nome", rotulo: "Nome", tipo: "text", obrigatorio: true, maxlength: NOME_MAX, valor: m.nome },
        { nome: "descricao", rotulo: "Descrição", tipo: "text", obrigatorio: true, valor: m.descricao },
    ];
    // PlanoRequestDTO: nome, valorMensal, duracaoMeses, modalidadeIds (não há "descricao").
    const CAMPOS_PLANO = async (p = {}) => {
        const vinculadas = (p.modalidades || []).map((m) => m.id);
        // Inativas só aparecem se já estiverem no plano (o backend permite mantê-las).
        const modalidades = toList(await apiFetch(ROUTES.modalidades.base))
            .filter((m) => ativo(m) || vinculadas.includes(m.id));
        return [
            { nome: "nome", rotulo: "Nome", tipo: "text", obrigatorio: true, maxlength: NOME_MAX, valor: p.nome },
            { nome: "valorMensal", rotulo: "Valor mensal (R$)", tipo: "number", step: "0.01", min: "0.01", obrigatorio: true, valor: p.valorMensal },
            { nome: "duracaoMeses", rotulo: "Duração (meses)", tipo: "number", step: "1", min: "1", obrigatorio: true, valor: p.duracaoMeses },
            {
                nome: "modalidadeIds",
                rotulo: "Modalidades",
                tipo: "checkboxes",
                opcoes: modalidades.map((m) => ({
                    valor: m.id,
                    rotulo: ativo(m) ? m.nome : `${m.nome} (inativa)`,
                    marcado: vinculadas.includes(m.id),
                })),
            },
        ];
    };
    // PUT /auth/contas/{pessoaId}: CriarContaRequestDTO só tem "senha".
    const CAMPOS_CONTA = [
        { nome: "senha", rotulo: "Nova senha", tipo: "password", obrigatorio: true },
    ];

    /* ---------- Validações específicas de catálogo ---------- */
    function validarModalidade(corpo) {
        if (!corpo.nome) return "Informe o nome da modalidade.";
        if (corpo.nome.length > NOME_MAX) return `O nome deve ter no máximo ${NOME_MAX} caracteres.`;
        if (!corpo.descricao) return "Informe a descrição da modalidade.";
        return null;
    }

    function validarPlano(corpo) {
        if (!corpo.nome) return "Informe o nome do plano.";
        if (corpo.nome.length > NOME_MAX) return `O nome deve ter no máximo ${NOME_MAX} caracteres.`;
        if (!Number.isFinite(corpo.valorMensal) || corpo.valorMensal <= 0) {
            return "O valor mensal deve ser maior que zero.";
        }
        if (Math.round(corpo.valorMensal * 100) !== corpo.valorMensal * 100) {
            return "O valor mensal deve ter no máximo 2 casas decimais.";
        }
        if (!Number.isInteger(corpo.duracaoMeses) || corpo.duracaoMeses < 1) {
            return "A duração deve ser de pelo menos 1 mês.";
        }
        if (!Array.isArray(corpo.modalidadeIds) || !corpo.modalidadeIds.length) {
            return "Selecione ao menos uma modalidade.";
        }
        return null;
    }

    function exigirValidacao(mensagem, erro) {
        if (!mensagem) return;
        showError(mensagem, erro);
        throw new Error("validacao");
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
            if (filtroTexto && (!Number.isInteger(filtroNumero) || filtroNumero < 1)) {
                showToast("Informe um número de contrato válido.", "erro");
                return;
            }

            tb.innerHTML = linhaVazia(colunas, "Carregando…");
            try {
                cache = toList(await apiFetch(cfg.listar(chkInativos ? chkInativos.checked : false, filtroNumero)));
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
                            await apiFetch(ROUTES.auth.conta(criado.id), {
                                method: "PUT",
                                body: { senha },
                                silencioso: true,
                            });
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
                } catch {
                    return;
                }
                abrirModal(`Editar ${obj.nome || ""}`.trim(), campos, async (corpo, erro) => {
                    if (cfg.editar.validar) {
                        exigirValidacao(cfg.editar.validar(corpo), erro);
                    }
                    await apiFetch(cfg.editar.rota(id), {
                        method: cfg.editar.metodo,
                        body: corpo,
                        alvoErro: erro,
                    });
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

        return {
            carregar,
            filtrar: (valor) => {
                if (inputFiltro) inputFiltro.value = valor == null ? "" : String(valor);
            },
            filtroAtual: () => (inputFiltro ? inputFiltro.value.trim() : ""),
        };
    }

    /* ---------- Conta de acesso (PUT /auth/contas/{pessoaId}) ---------- */
    function acaoConta() {
        return {
            acao: "conta",
            rotulo: "Conta de acesso",
            visivel: ativo, // o backend recusa (422) criar conta para pessoa inativa
            executar: async (o) => {
                abrirModal(`Conta de acesso — ${o.nome || `#${o.id}`}`, CAMPOS_CONTA, async (corpo, erro) => {
                    if (!senhaValida(corpo.senha)) {
                        exigirValidacao(MSG_SENHA, erro);
                    }
                    await apiFetch(ROUTES.auth.conta(o.id), {
                        method: "PUT",
                        body: corpo,
                        alvoErro: erro,
                    });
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
            { rotulo: "Nome", render: (o) => `<strong>${esc(o.nome)}</strong>` },
            { rotulo: "E-mail", render: (o) => esc(o.email) },
            { rotulo: "Perfil", render: (o) => esc(o.perfil) },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: {
            botao: "Cadastrar funcionário",
            rota: ROUTES.funcionarios.cadastros,
            campos: CAMPOS_NOVO_FUNCIONARIO,
            validar: (c) => validarDadosCadastroPessoa(c, { exigirSenha: true }) || (!c.perfil ? "Selecione o perfil." : null),
            sucesso: "Funcionário cadastrado.",
        },
        editar: {
            rota: ROUTES.funcionarios.porId,
            metodo: "PUT",
            campos: CAMPOS_PESSOA,
            validar: validarDadosAtualizacaoPessoa,
        },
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
        busca: ["nome", "email", "cpf", "matricula"],
        listar: (inativos) => (inativos ? ROUTES.alunos.todos : ROUTES.alunos.listar),
        colunas: [
            { rotulo: "Nome", render: (o) => `<strong>${esc(o.nome)}</strong>` },
            { rotulo: "E-mail", render: (o) => esc(o.email) },
            { rotulo: "Matrícula", render: (o) => esc(o.matricula || "—") },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: {
            botao: "Cadastrar aluno",
            rota: ROUTES.alunos.cadastros,
            campos: CAMPOS_NOVA_PESSOA,
            validar: (c) => validarDadosCadastroPessoa(c, { exigirSenha: true }),
            sucesso: "Aluno cadastrado.",
            contaSeparada: true,
        },
        editar: {
            rota: ROUTES.alunos.porId,
            metodo: "PUT",
            campos: CAMPOS_PESSOA,
            validar: validarDadosAtualizacaoPessoa,
        },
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
            { rotulo: "Nome", render: (o) => `<strong>${esc(o.nome)}</strong>` },
            { rotulo: "Descrição", render: (o) => esc(o.descricao || "—") },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: {
            botao: "Nova modalidade",
            rota: ROUTES.modalidades.base,
            campos: () => CAMPOS_MODALIDADE(),
            validar: validarModalidade,
            sucesso: "Modalidade criada.",
        },
        editar: {
            rota: ROUTES.modalidades.porId,
            metodo: "PATCH",
            campos: CAMPOS_MODALIDADE,
            validar: validarModalidade,
        },
        alternar: { ativar: ROUTES.modalidades.ativar, desativar: ROUTES.modalidades.desativar },
    });

    gerenciadores.planos = criarGerenciador({
        aba: "planos",
        titulo: "Planos",
        vazio: "Nenhum plano cadastrado.",
        busca: ["nome"],
        listar: () => ROUTES.planos.base,
        colunas: [
            { rotulo: "Nome", render: (o) => `<strong>${esc(o.nome)}</strong>` },
            { rotulo: "Modalidades", render: (o) => esc(formatarModalidades(o)) },
            { rotulo: "Valor", render: (o) => moeda(o.valorMensal) },
            { rotulo: "Duração", render: (o) => (o.duracaoMeses ? `${esc(o.duracaoMeses)} meses` : "—") },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: {
            botao: "Novo plano",
            rota: ROUTES.planos.base,
            campos: CAMPOS_PLANO,
            validar: validarPlano,
            sucesso: "Plano criado.",
        },
        editar: {
            rota: ROUTES.planos.porId,
            metodo: "PATCH",
            campos: CAMPOS_PLANO,
            validar: validarPlano,
        },
        alternar: { ativar: ROUTES.planos.ativar, desativar: ROUTES.planos.desativar },
        extras: [{
            acao: "detalhes",
            rotulo: "Detalhes",
            executar: (o) => abrirDetalhesPlano(o.id),
        }],
    });

    gerenciadores.contratos = criarGerenciador({
        aba: "contratos",
        titulo: "Contratos",
        vazio: "Nenhum contrato registrado.",
        busca: ["id", "nomeAluno", "nomePlano", "matricula", "statusContrato"],
        listar: () => ROUTES.contratos.base,
        colunas: [
            { rotulo: "#", render: (o) => esc(o.id) },
            { rotulo: "Aluno", render: (o) => esc(o.nomeAluno || "—") },
            { rotulo: "Plano", render: (o) => esc(o.nomePlano || "—") },
            { rotulo: "Início", render: (o) => data(o.dataInicio) },
            { rotulo: "Fim", render: (o) => data(o.dataFim) },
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
                    {
                        nome: "alunoId",
                        rotulo: "Aluno",
                        tipo: "select",
                        numero: true,
                        obrigatorio: true,
                        opcoes: alunos.map((a) => ({ valor: a.id, rotulo: a.nome || `Aluno #${a.id}` })),
                    },
                    {
                        nome: "planoId",
                        rotulo: "Plano",
                        tipo: "select",
                        numero: true,
                        obrigatorio: true,
                        opcoes: planosAtivos.map((p) => ({
                            valor: p.id,
                            rotulo: `${p.nome || `Plano #${p.id}`} — ${moeda(p.valorMensal)}`,
                        })),
                    },
                ];
            },
        },
        extras: [
            {
                acao: "detalhes",
                rotulo: "Detalhes",
                executar: (o) => abrirDetalhesContrato(o.id),
            },
            {
                acao: "pagamentos",
                rotulo: "Pagamentos",
                executar: (o) => {
                    gerenciadores.pagamentos.filtrar(o.id);
                    abrirAba("pagamentos");
                },
            },
            {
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
            },
        ],
    });

    gerenciadores.pagamentos = criarGerenciador({
        aba: "pagamentos",
        titulo: "Pagamentos",
        vazio: "Nenhum pagamento registrado.",
        filtroContrato: true,
        listar: (_, contratoId) => (contratoId ? ROUTES.pagamentos.porContrato(contratoId) : ROUTES.pagamentos.base),
        colunas: [
            { rotulo: "Contrato", render: (o) => esc(o.contratoId) },
            { rotulo: "Data", render: (o) => data(o.dataPagamento) },
            { rotulo: "Valor", render: (o) => moeda(o.valorPagamento) },
            { rotulo: "Forma", render: (o) => esc(formatarFormaPagamento(o.formaPagamento)) },
            { rotulo: "Situação", render: () => badgeSituacao("REGISTRADO") },
        ],
        criar: {
            botao: "Registrar pagamento",
            sucesso: "Pagamento registrado.",
            rota: ROUTES.pagamentos.base,
            validar: (c) => (!Number.isInteger(c.contratoId) || c.contratoId < 1 ? "Informe um número de contrato válido." : null),
            corpo: (c) => ({ contratoId: c.contratoId, formaPagamento: c.formaPagamento }),
            campos: () => [
                {
                    nome: "contratoId",
                    rotulo: "Número do contrato",
                    tipo: "number",
                    step: "1",
                    min: "1",
                    obrigatorio: true,
                    valor: gerenciadores.pagamentos.filtroAtual(),
                },
                {
                    nome: "formaPagamento",
                    rotulo: "Forma de pagamento",
                    tipo: "select",
                    obrigatorio: true,
                    opcoes: FORMAS_PAGAMENTO.map((f) => ({ valor: f, rotulo: formatarFormaPagamento(f) })),
                },
            ],
        },
    });

    /* ---------- Meus dados ---------- */
    const carregarDados = configurarMeusDados({
        rota: ROUTES.funcionarios.porId(sessao.id),
        camposSomenteLeitura: (perfil) => [
            ["perfil", "Perfil", perfil.perfil],
            ["admissao", "Data de admissão", data(perfil.dataAdmissao)],
        ],
    });

    /* ---------- Abas & Início ---------- */
    const abrirAba = configurarAbas((nome) => {
        if (gerenciadores[nome]) gerenciadores[nome].carregar();
        else if (nome === "dados") carregarDados();
    });
    $("btn-sair").addEventListener("click", logout);
    configurarAlterarSenha();

    abrirAba("funcionarios");
    carregarSaudacao(ROUTES.funcionarios.porId(sessao.id), "Administrador");
})();
