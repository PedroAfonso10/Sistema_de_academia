(function () {
    const sessao = requireAuth(["FUNCIONARIO", "ADMIN"]);
    if (!sessao) return;
    if (sessao.papel === "ADMIN") $("link-admin").hidden = false;

    /* ============================================================
     * CONTRATO COM O BACKEND (conforme os DTOs)
     * ============================================================ */
    // Campos do formulário "Cadastrar aluno" (POST /alunos/cadastros).
    // AlunoRequestDTO. A senha NÃO faz parte dele: vai depois em PUT /auth/contas/{id}.
    const CAMPOS_NOVO_ALUNO = [
        { nome: "nome", rotulo: "Nome completo", tipo: "text", obrigatorio: true },
        { nome: "email", rotulo: "E-mail", tipo: "email", obrigatorio: true },
        { nome: "cpf", rotulo: "CPF", tipo: "text", obrigatorio: true },
        { nome: "dataNascimento", rotulo: "Data de nascimento", tipo: "date", obrigatorio: true },
        { nome: "senha", rotulo: "Senha inicial", tipo: "password", obrigatorio: true },
    ];
    const corpoNovoContrato = (alunoId, planoId) => ({ alunoId, planoId });
    const corpoAlterarSenha = (atual, nova) => ({ senhaAtual: atual, novaSenha: nova });
    // PessoaAtualizarRequestDTO: só estes três campos são alteráveis.
    const camposPessoa = (p) => [
        { nome: "nome", rotulo: "Nome completo", tipo: "text", valor: p.nome },
        { nome: "email", rotulo: "E-mail", tipo: "email", valor: p.email },
        { nome: "dataNascimento", rotulo: "Data de nascimento", tipo: "date", valor: p.dataNascimento },
    ];
    const senhaValida = (s) => s.length >= 6 && s.length <= 72;
    const MSG_SENHA = "A senha deve ter entre 6 e 72 caracteres.";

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

    function linhaVazia(colunas, texto) {
        return `<tr><td class="vazio" colspan="${colunas}">${esc(texto)}</td></tr>`;
    }

    function ativo(obj) {
        if (obj.ativo !== undefined) return obj.ativo !== false;
        const s = String(pick(obj, ["situacao", "status"], "ATIVO")).toUpperCase();
        return !(s.startsWith("INATIV") || s.startsWith("CANCEL"));
    }

    function badgeSituacao(texto) {
        const t = String(texto || "").toUpperCase();
        let classe = "badge--warn";
        if (["ATIVO", "ATIVA", "PAGO", "CONFIRMADO", "VIGENTE"].includes(t)) classe = "badge--ok";
        if (t.startsWith("CANCEL") || t.startsWith("INATIV") || t === "VENCIDO") classe = "badge--off";
        return `<span class="badge ${classe}">${esc(texto || "—")}</span>`;
    }

    function badgeAtivo(obj) {
        return ativo(obj) ? '<span class="badge badge--ok">Ativo</span>' : '<span class="badge badge--off">Inativo</span>';
    }

    function nomeDe(entidade, prefixoId, ...chaves) {
        const v = pick(entidade, chaves, null);
        if (v) return v;
        const inner = entidade[prefixoId];
        if (inner && typeof inner === "object" && inner.nome) return inner.nome;
        const id = pick(entidade, [`${prefixoId}Id`], "");
        return id ? `${prefixoId} #${id}` : "—";
    }

    /* ---------- Modal ---------- */
    function abrirModal(titulo, camposHtml, aoEnviar, textoBotao = "Salvar") {
        const fundo = document.createElement("div");
        fundo.className = "modal-fundo";
        fundo.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
        <h2>${esc(titulo)}</h2>
        <div class="alerta" role="alert" hidden></div>
        <form novalidate>
          <div class="grid-form">${camposHtml}</div>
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
            const btn = form.querySelector("button[type=submit]");
            btn.disabled = true;
            try {
                await aoEnviar(form, erro);
                fechar();
            } catch {
                /* erro já exibido no modal */
            } finally {
                btn.disabled = false;
            }
        });

        const primeiro = form.querySelector("input, select");
        if (primeiro) primeiro.focus();
        return { form, erro, fechar };
    }

    function campoHtml(c) {
        return `<div class="campo"><label for="m-${esc(c.nome)}">${esc(c.rotulo)}</label>
      <input id="m-${esc(c.nome)}" name="${esc(c.nome)}" type="${esc(c.tipo || "text")}"
        value="${esc(c.valor || "")}" ${c.obrigatorio ? "required" : ""}></div>`;
    }

    function lerForm(form) {
        const corpo = {};
        form.querySelectorAll("input[name]").forEach((i) => {
            // Senha vai como digitada (o login também não faz trim).
            const v = i.type === "password" ? i.value : i.value.trim();
            corpo[i.name] = v === "" ? null : v;
        });
        return corpo;
    }

    /* ---------- Abas ---------- */
    const carregadores = {
        alunos: carregarAlunos,
        contratos: carregarContratos,
        pagamentos: carregarPagamentos,
        catalogo: carregarCatalogo,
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

    document.querySelectorAll(".aba").forEach((b) => b.addEventListener("click", () => abrirAba(b.dataset.aba)));
    $("btn-sair").addEventListener("click", logout);

    /* ============================================================
     * ALUNOS
     * ============================================================ */
    let alunosCache = [];

    async function carregarAlunos() {
        const tb = $("tb-alunos");
        tb.innerHTML = linhaVazia(5, "Carregando…");
        try {
            const rota = $("chk-inativos").checked ? ROUTES.alunos.todos : ROUTES.alunos.listar;
            alunosCache = toList(await apiFetch(rota));
            renderAlunos();
        } catch {
            tb.innerHTML = linhaVazia(5, "Não foi possível carregar os alunos.");
        }
    }

    function renderAlunos() {
        const tb = $("tb-alunos");
        const termo = $("busca-alunos").value.trim().toLowerCase();
        const lista = alunosCache.filter((a) =>
            !termo || [a.nome, a.email, a.cpf].some((v) => String(v || "").toLowerCase().includes(termo))
        );
        if (!lista.length) {
            tb.innerHTML = linhaVazia(5, termo ? "Nenhum aluno encontrado para esse filtro." : "Nenhum aluno cadastrado ainda.");
            return;
        }
        tb.innerHTML = lista
            .map((a) => `<tr>
        <td><strong>${esc(pick(a, ["nome"]))}</strong></td>
        <td>${esc(pick(a, ["email"]))}</td>
        <td>${esc(pick(a, ["matricula"]))}</td>
        <td>${badgeAtivo(a)}</td>
        <td>
          <button class="btn btn--ghost btn--sm" data-acao="editar" data-id="${esc(a.id)}">Editar</button>
          ${ativo(a) ? `<button class="btn btn--ghost btn--sm" data-acao="senha" data-id="${esc(a.id)}">Definir senha</button>` : ""}
          ${ativo(a)
                ? `<button class="btn btn--danger btn--sm" data-acao="desativar" data-id="${esc(a.id)}">Desativar</button>`
                : `<button class="btn btn--sm" data-acao="reativar" data-id="${esc(a.id)}">Reativar</button>`}
        </td>
      </tr>`)
            .join("");
    }

    // GET /alunos/todos é exclusivo de ADMIN.
    $("chk-inativos").closest("label").hidden = sessao.papel !== "ADMIN";
    $("chk-inativos").addEventListener("change", carregarAlunos);
    $("busca-alunos").addEventListener("input", renderAlunos);

    $("btn-novo-aluno").addEventListener("click", () => {
        abrirModal("Cadastrar aluno", CAMPOS_NOVO_ALUNO.map(campoHtml).join(""), async (form, erro) => {
            const { senha, ...aluno } = lerForm(form);
            aluno.cpf = aluno.cpf.replace(/\D/g, "");
            if (!senhaValida(senha)) {
                showError(MSG_SENHA, erro);
                throw new Error("validacao");
            }
            const criado = await apiFetch(ROUTES.alunos.cadastros, { method: "POST", body: aluno, alvoErro: erro });
            try {
                await apiFetch(ROUTES.auth.conta(criado.id), { method: "PUT", body: { senha }, silencioso: true });
                showToast("Aluno cadastrado.", "ok");
            } catch (e) {
                // O aluno já existe: não reenviar o cadastro (daria CPF duplicado).
                showToast(`Aluno cadastrado, mas a senha não foi salva: ${e.message} Use "Definir senha".`, "erro");
            }
            carregarAlunos();
        }, "Cadastrar");
    });

    $("tb-alunos").addEventListener("click", async (e) => {
        const btn = e.target.closest("button[data-acao]");
        if (!btn) return;
        const id = btn.dataset.id;

        if (btn.dataset.acao === "editar") {
            editarAluno(id);
        } else if (btn.dataset.acao === "senha") {
            definirSenha(id);
        } else if (btn.dataset.acao === "desativar" || btn.dataset.acao === "reativar") {
            const desativar = btn.dataset.acao === "desativar";
            const aviso = sessao.papel === "ADMIN" ? "" : " Ele sairá desta lista e a reativação pela tela exige um ADMIN.";
            if (desativar && !confirm(`Desativar este aluno?${aviso}`)) return;
            btn.disabled = true;
            try {
                await apiFetch(desativar ? ROUTES.alunos.desativar(id) : ROUTES.alunos.reativar(id), { method: "PATCH" });
                showToast(desativar ? "Aluno desativado." : "Aluno reativado.", "ok");
                carregarAlunos();
            } catch {
                btn.disabled = false;
            }
        }
    });

    async function editarAluno(id) {
        let aluno;
        try {
            aluno = await apiFetch(ROUTES.alunos.porId(id));
        } catch {
            return;
        }
        abrirModal(`Editar ${aluno.nome || "aluno"}`, camposPessoa(aluno).map(campoHtml).join(""), async (form, erro) => {
            await apiFetch(ROUTES.alunos.porId(id), { method: "PUT", body: lerForm(form), alvoErro: erro });
            showToast("Aluno atualizado.", "ok");
            carregarAlunos();
        });
    }

    function definirSenha(id) {
        const campo = { nome: "senha", rotulo: "Nova senha", tipo: "password", obrigatorio: true };
        abrirModal("Definir senha do aluno", campoHtml(campo), async (form, erro) => {
            const { senha } = lerForm(form);
            if (!senhaValida(senha)) {
                showError(MSG_SENHA, erro);
                throw new Error("validacao");
            }
            await apiFetch(ROUTES.auth.conta(id), { method: "PUT", body: { senha }, alvoErro: erro });
            showToast("Senha definida.", "ok");
        });
    }

    /* ============================================================
     * CONTRATOS
     * ============================================================ */
    async function carregarContratos() {
        const tb = $("tb-contratos");
        tb.innerHTML = linhaVazia(7, "Carregando…");
        try {
            const lista = toList(await apiFetch(ROUTES.contratos.base));
            if (!lista.length) {
                tb.innerHTML = linhaVazia(7, "Nenhum contrato registrado. Crie o primeiro em Novo contrato.");
                return;
            }
            tb.innerHTML = lista
                .map((c) => {
                    return `<tr>
            <td>${esc(c.id)}</td>
            <td>${esc(nomeDe(c, "aluno", "alunoNome", "nomeAluno"))}</td>
            <td>${esc(nomeDe(c, "plano", "planoNome", "nomePlano"))}</td>
            <td>${data(pick(c, ["dataInicio", "inicio"], ""))}</td>
            <td>${data(pick(c, ["dataFim", "fim", "dataTermino"], ""))}</td>
            <td>${badgeSituacao(c.statusContrato)}</td>
            <td>
              <button class="btn btn--ghost btn--sm" data-acao="pagamentos" data-id="${esc(c.id)}">Pagamentos</button>
              ${c.statusContrato === "ATIVO" ? `<button class="btn btn--danger btn--sm" data-acao="cancelar" data-id="${esc(c.id)}">Cancelar</button>` : ""}
            </td>
          </tr>`;
                })
                .join("");
        } catch {
            tb.innerHTML = linhaVazia(7, "Não foi possível carregar os contratos.");
        }
    }

    $("tb-contratos").addEventListener("click", async (e) => {
        const btn = e.target.closest("button[data-acao]");
        if (!btn) return;
        const id = btn.dataset.id;
        if (btn.dataset.acao === "pagamentos") {
            $("filtro-contrato").value = id;
            abrirAba("pagamentos");
        } else if (btn.dataset.acao === "cancelar") {
            if (!confirm(`Cancelar o contrato #${id}? Essa ação não pode ser desfeita.`)) return;
            btn.disabled = true;
            try {
                await apiFetch(ROUTES.contratos.cancelar(id), { method: "PATCH" });
                showToast("Contrato cancelado.", "ok");
                carregarContratos();
            } catch {
                btn.disabled = false;
            }
        }
    });

    $("btn-novo-contrato").addEventListener("click", async () => {
        let alunos, planos;
        try {
            [alunos, planos] = await Promise.all([
                apiFetch(ROUTES.alunos.listar).then(toList),
                apiFetch(ROUTES.planos.base).then(toList),
            ]);
        } catch {
            return;
        }
        planos = planos.filter(ativo);
        if (!alunos.length || !planos.length) {
            showToast("Cadastre ao menos um aluno e tenha um plano ativo para criar contratos.", "erro");
            return;
        }
        const opcoes = (lista, rotuloFn) =>
            lista.map((x) => `<option value="${esc(x.id)}">${esc(rotuloFn(x))}</option>`).join("");

        abrirModal(
            "Novo contrato",
            `<div class="campo"><label for="m-aluno">Aluno</label>
         <select id="m-aluno" required>${opcoes(alunos, (a) => a.nome || `Aluno #${a.id}`)}</select></div>
       <div class="campo"><label for="m-plano">Plano</label>
         <select id="m-plano" required>${opcoes(planos, (p) => `${p.nome || "Plano #" + p.id} — ${moeda(pick(p, ["valor", "preco", "valorMensal"], null))}`)}</select></div>`,
            async (form, erro) => {
                await apiFetch(ROUTES.contratos.base, {
                    method: "POST",
                    body: corpoNovoContrato(Number(form.querySelector("#m-aluno").value), Number(form.querySelector("#m-plano").value)),
                    alvoErro: erro,
                });
                showToast("Contrato criado.", "ok");
                carregarContratos();
            },
            "Criar contrato"
        );
    });

    /* ============================================================
     * PAGAMENTOS
     * ============================================================ */
    async function carregarPagamentos() {
        const tb = $("tb-pagamentos");
        const contratoId = $("filtro-contrato").value.trim();
        tb.innerHTML = linhaVazia(5, "Carregando…");
        try {
            const rota = contratoId ? ROUTES.pagamentos.porContrato(contratoId) : ROUTES.pagamentos.base;
            const lista = toList(await apiFetch(rota));
            if (!lista.length) {
                tb.innerHTML = linhaVazia(5, contratoId ? "Nenhum pagamento neste contrato." : "Nenhum pagamento registrado.");
                return;
            }
            tb.innerHTML = lista
                .map((p) => `<tr>
          <td>${esc(pick(p, ["contratoId"], p.contrato && p.contrato.id))}</td>
          <td>${data(pick(p, ["dataPagamento", "data", "criadoEm"], ""))}</td>
          <td>${moeda(p.valorPagamento)}</td>
          <td>${esc(pick(p, ["formaPagamento", "forma"]))}</td>
          <td>${badgeSituacao(pick(p, ["situacao", "status"], "REGISTRADO"))}</td>
        </tr>`)
                .join("");
        } catch {
            tb.innerHTML = linhaVazia(5, "Não foi possível carregar os pagamentos.");
        }
    }

    $("form-filtro-contrato").addEventListener("submit", (e) => { e.preventDefault(); carregarPagamentos(); });
    $("btn-limpar-filtro").addEventListener("click", () => { $("filtro-contrato").value = ""; carregarPagamentos(); });

    $("btn-novo-pagamento").addEventListener("click", () => {
        const formas = FORMAS_PAGAMENTO.map((f) => `<option value="${f}">${f.charAt(0) + f.slice(1).toLowerCase()}</option>`).join("");
        abrirModal(
            "Registrar pagamento",
            `<div class="campo"><label for="m-contrato">Número do contrato</label>
         <input id="m-contrato" type="number" min="1" required value="${esc($("filtro-contrato").value)}"></div>
       <div class="campo"><label for="m-forma">Forma de pagamento</label>
         <select id="m-forma" required>${formas}</select></div>`,
            async (form, erro) => {
                const contratoId = Number(form.querySelector("#m-contrato").value);
                if (!contratoId) {
                    showError("Informe o número do contrato.", erro);
                    throw new Error("validacao");
                }
                await apiFetch(ROUTES.pagamentos.base, {
                    method: "POST",
                    body: { contratoId, formaPagamento: form.querySelector("#m-forma").value },
                    alvoErro: erro,
                });
                showToast("Pagamento registrado.", "ok");
                carregarPagamentos();
            },
            "Registrar"
        );
    });

    /* ============================================================
     * CATÁLOGO (somente leitura)
     * ============================================================ */
    async function carregarCatalogo() {
        const tbP = $("tb-planos");
        const tbM = $("tb-modalidades");
        tbP.innerHTML = linhaVazia(4, "Carregando…");
        tbM.innerHTML = linhaVazia(3, "Carregando…");

        apiFetch(ROUTES.planos.base)
            .then((d) => {
                const l = toList(d);
                tbP.innerHTML = l.length
                    ? l.map((p) => `<tr>
              <td><strong>${esc(pick(p, ["nome", "titulo"]))}</strong></td>
              <td>${esc((p.modalidades || []).map((m) => m.nome).join(", ") || "—")}</td>
              <td>${moeda(pick(p, ["valor", "preco", "valorMensal"], null))}</td>
              <td>${badgeAtivo(p)}</td></tr>`).join("")
                    : linhaVazia(4, "Nenhum plano cadastrado.");
            })
            .catch(() => (tbP.innerHTML = linhaVazia(4, "Não foi possível carregar os planos.")));

        apiFetch(ROUTES.modalidades.base)
            .then((d) => {
                const l = toList(d);
                tbM.innerHTML = l.length
                    ? l.map((m) => `<tr>
              <td><strong>${esc(pick(m, ["nome"]))}</strong></td>
              <td>${esc(pick(m, ["descricao"]))}</td>
              <td>${badgeAtivo(m)}</td></tr>`).join("")
                    : linhaVazia(3, "Nenhuma modalidade cadastrada.");
            })
            .catch(() => (tbM.innerHTML = linhaVazia(3, "Não foi possível carregar as modalidades.")));
    }

    /* ============================================================
     * MEUS DADOS / SENHA
     * ============================================================ */
    async function carregarDados() {
        const alvo = $("campos-dados");
        alvo.innerHTML = '<p class="vazio">Carregando…</p>';
        try {
            const perfil = await apiFetch(ROUTES.funcionarios.porId(sessao.id), { alvoErro: $("erro-dados") });
            alvo.innerHTML = camposPessoa(perfil)
                    .map((c) => campoHtml(c).replace(/id="m-/, 'id="dado-').replace(/for="m-/, 'for="dado-'))
                    .join("") +
                // Somente leitura (sem name, não vão no PUT).
                [["perfil", "Perfil", perfil.perfil], ["admissao", "Data de admissão", data(perfil.dataAdmissao)]]
                    .map(([id, rotulo, valor]) => `<div class="campo"><label for="dado-${id}">${rotulo}</label>
                      <input id="dado-${id}" value="${esc(valor)}" disabled></div>`)
                    .join("");
        } catch {
            alvo.innerHTML = "";
        }
    }

    $("form-dados").addEventListener("submit", async (e) => {
        e.preventDefault();
        clearError($("erro-dados"));
        const btn = e.target.querySelector("button[type=submit]");
        btn.disabled = true;
        try {
            await apiFetch(ROUTES.funcionarios.porId(sessao.id), { method: "PUT", body: lerForm(e.target), alvoErro: $("erro-dados") });
            showToast("Dados atualizados.", "ok");
            carregarDados();
        } catch {
            /* erro exibido no card */
        } finally {
            btn.disabled = false;
        }
    });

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

    /* ---------- Início ---------- */
    abrirAba("alunos");
    apiFetch(ROUTES.funcionarios.porId(sessao.id), { silencioso: true })
        .then((f) => { if (f && f.nome) $("saudacao").textContent = `Olá, ${f.nome.split(" ")[0]}`; })
        .catch(() => {});
})();
