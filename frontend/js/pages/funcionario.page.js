import { logout, requireAuth } from "../core/auth.storage.js";
import { FORMAS_PAGAMENTO } from "../core/config.js";
import { MSG_SENHA, corpoNovoContrato } from "../domain/constants.js";
import {
    ativo,
    formatarData,
    formatarFormaPagamento,
    formatarModalidades,
    moeda,
} from "../domain/formatters.js";
import {
    senhaValida,
    validarDadosAtualizacaoPessoa,
    validarDadosCadastroPessoa,
    validarNumeroContrato,
} from "../domain/validators.js";
import { AlunoService } from "../services/aluno.service.js";
import { AuthService } from "../services/auth.service.js";
import { ContratoService } from "../services/contrato.service.js";
import { FuncionarioService } from "../services/funcionario.service.js";
import { ModalidadeService } from "../services/modalidade.service.js";
import { PagamentoService } from "../services/pagamento.service.js";
import { PlanoService } from "../services/plano.service.js";
import { carregarSaudacao, configurarAlterarSenha, configurarMeusDados } from "../ui/account.ui.js";
import { abrirDetalhesContrato, abrirDetalhesPlano } from "../ui/details.ui.js";
import { $, badgeAtivo, badgeSituacao, esc, linhaVazia } from "../ui/dom.js";
import { showError, showToast } from "../ui/feedback.js";
import { CAMPOS_CONTA, CAMPOS_NOVA_PESSOA, CAMPOS_PESSOA } from "../ui/form.js";
import { abrirModal } from "../ui/modal.js";
import { configurarAbas } from "../ui/tabs.js";

const sessao = requireAuth(["FUNCIONARIO", "ADMIN"]);
if (sessao) {
    if (sessao.papel === "ADMIN") $("link-admin").hidden = false;

    let alunosCache = [];

    async function carregarAlunos() {
        const tb = $("tb-alunos");
        tb.innerHTML = linhaVazia(5, "Carregando…");
        try {
            alunosCache = await AlunoService.listar($("chk-inativos").checked);
            renderAlunos();
        } catch {
            tb.innerHTML = linhaVazia(5, "Não foi possível carregar os alunos.");
        }
    }

    function renderAlunos() {
        const tb = $("tb-alunos");
        const termo = $("busca-alunos").value.trim().toLowerCase();
        const lista = alunosCache.filter((a) =>
            !termo || [a.nome, a.email, a.cpf, a.matricula].some((v) => String(v || "").toLowerCase().includes(termo))
        );
        if (!lista.length) {
            tb.innerHTML = linhaVazia(5, termo ? "Nenhum aluno encontrado para esse filtro." : "Nenhum aluno cadastrado ainda.");
            return;
        }
        tb.innerHTML = lista
            .map((a) => {
                const estaAtivo = ativo(a);
                return `<tr>
        <td><strong>${esc(a.nome)}</strong></td>
        <td>${esc(a.email)}</td>
        <td>${esc(a.matricula || "—")}</td>
        <td>${badgeAtivo(a)}</td>
        <td>
          <button class="btn btn--ghost btn--sm" data-acao="editar" data-id="${esc(a.id)}">Editar</button>
          ${estaAtivo ? `<button class="btn btn--ghost btn--sm" data-acao="senha" data-id="${esc(a.id)}">Definir senha</button>` : ""}
          ${estaAtivo
                ? `<button class="btn btn--danger btn--sm" data-acao="desativar" data-id="${esc(a.id)}">Desativar</button>`
                : `<button class="btn btn--sm" data-acao="reativar" data-id="${esc(a.id)}">Reativar</button>`}
        </td>
      </tr>`;
            })
            .join("");
    }

    // GET /alunos/todos é exclusivo de ADMIN.
    $("chk-inativos").closest("label").hidden = sessao.papel !== "ADMIN";
    $("chk-inativos").addEventListener("change", carregarAlunos);
    $("busca-alunos").addEventListener("input", renderAlunos);

    $("btn-novo-aluno").addEventListener("click", () => {
        abrirModal("Cadastrar aluno", CAMPOS_NOVA_PESSOA, async (corpo, erro) => {
            const falha = validarDadosCadastroPessoa(corpo, { exigirSenha: true });
            if (falha) {
                showError(falha, erro);
                throw new Error("validacao");
            }
            const { senha, ...aluno } = corpo;
            const criado = await AlunoService.cadastrar(aluno, { alvoErro: erro });
            try {
                await AuthService.definirSenhaConta(criado.id, senha, { silencioso: true });
                showToast("Aluno cadastrado.", "ok");
            } catch (e) {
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
                await (desativar ? AlunoService.desativar(id) : AlunoService.ativar(id));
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
            aluno = await AlunoService.buscarPorId(id);
        } catch {
            return;
        }
        abrirModal(`Editar ${aluno.nome || "aluno"}`, CAMPOS_PESSOA(aluno), async (corpo, erro) => {
            const falha = validarDadosAtualizacaoPessoa(corpo);
            if (falha) {
                showError(falha, erro);
                throw new Error("validacao");
            }
            await AlunoService.atualizar(id, corpo, { alvoErro: erro });
            showToast("Aluno atualizado.", "ok");
            carregarAlunos();
        });
    }

    function definirSenha(id) {
        abrirModal("Definir senha do aluno", CAMPOS_CONTA, async (corpo, erro) => {
            if (!senhaValida(corpo.senha)) {
                showError(MSG_SENHA, erro);
                throw new Error("validacao");
            }
            await AuthService.definirSenhaConta(id, corpo.senha, { alvoErro: erro });
            showToast("Senha definida.", "ok");
        });
    }

    async function carregarContratos() {
        const tb = $("tb-contratos");
        tb.innerHTML = linhaVazia(7, "Carregando…");
        try {
            const lista = await ContratoService.listar();
            if (!lista.length) {
                tb.innerHTML = linhaVazia(7, "Nenhum contrato registrado. Crie o primeiro em Novo contrato.");
                return;
            }
            tb.innerHTML = lista
                .map((c) => `<tr>
            <td>${esc(c.id)}</td>
            <td>${esc(c.nomeAluno || "—")}</td>
            <td>${esc(c.nomePlano || "—")}</td>
            <td>${formatarData(c.dataInicio)}</td>
            <td>${formatarData(c.dataFim)}</td>
            <td>${badgeSituacao(c.statusContrato)}</td>
            <td>
              <button class="btn btn--ghost btn--sm" data-acao="detalhes" data-id="${esc(c.id)}">Detalhes</button>
              <button class="btn btn--ghost btn--sm" data-acao="pagamentos" data-id="${esc(c.id)}">Pagamentos</button>
              ${c.statusContrato === "ATIVO" ? `<button class="btn btn--danger btn--sm" data-acao="cancelar" data-id="${esc(c.id)}">Cancelar</button>` : ""}
            </td>
          </tr>`)
                .join("");
        } catch {
            tb.innerHTML = linhaVazia(7, "Não foi possível carregar os contratos.");
        }
    }

    $("tb-contratos").addEventListener("click", async (e) => {
        const btn = e.target.closest("button[data-acao]");
        if (!btn) return;
        const id = btn.dataset.id;

        if (btn.dataset.acao === "detalhes") {
            abrirDetalhesContrato(id);
        } else if (btn.dataset.acao === "pagamentos") {
            $("filtro-contrato").value = id;
            abrirAba("pagamentos");
        } else if (btn.dataset.acao === "cancelar") {
            if (!confirm(`Cancelar o contrato #${id}? Essa ação não pode ser desfeita.`)) return;
            btn.disabled = true;
            try {
                await ContratoService.cancelar(id);
                showToast("Contrato cancelado.", "ok");
                carregarContratos();
            } catch {
                btn.disabled = false;
            }
        }
    });

    $("btn-novo-contrato").addEventListener("click", async () => {
        let alunos;
        let planos;
        try {
            [alunos, planos] = await Promise.all([
                AlunoService.listar(false),
                PlanoService.listar(),
            ]);
        } catch {
            return;
        }
        planos = planos.filter(ativo);
        if (!alunos.length || !planos.length) {
            showToast("Cadastre ao menos um aluno e tenha um plano ativo para criar contratos.", "erro");
            return;
        }

        abrirModal(
            "Novo contrato",
            [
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
                    opcoes: planos.map((p) => ({
                        valor: p.id,
                        rotulo: `${p.nome || `Plano #${p.id}`} — ${moeda(p.valorMensal)}`,
                    })),
                },
            ],
            async (corpo, erro) => {
                await ContratoService.criar(corpoNovoContrato(corpo.alunoId, corpo.planoId), { alvoErro: erro });
                showToast("Contrato criado.", "ok");
                carregarContratos();
            },
            "Criar contrato"
        );
    });

    async function carregarPagamentos() {
        const tb = $("tb-pagamentos");
        const filtroTexto = $("filtro-contrato").value.trim();
        const contratoId = filtroTexto ? Number(filtroTexto) : null;
        if (filtroTexto) {
            const falhaFiltro = validarNumeroContrato(contratoId);
            if (falhaFiltro) {
                showToast(falhaFiltro, "erro");
                return;
            }
        }

        tb.innerHTML = linhaVazia(5, "Carregando…");
        try {
            const lista = await PagamentoService.listar(contratoId);
            if (!lista.length) {
                tb.innerHTML = linhaVazia(5, contratoId ? "Nenhum pagamento neste contrato." : "Nenhum pagamento registrado.");
                return;
            }
            tb.innerHTML = lista
                .map((p) => `<tr>
          <td>${esc(p.contratoId)}</td>
          <td>${formatarData(p.dataPagamento)}</td>
          <td>${moeda(p.valorPagamento)}</td>
          <td>${esc(formatarFormaPagamento(p.formaPagamento))}</td>
          <td>${badgeSituacao("REGISTRADO")}</td>
        </tr>`)
                .join("");
        } catch {
            tb.innerHTML = linhaVazia(5, "Não foi possível carregar os pagamentos.");
        }
    }

    $("form-filtro-contrato").addEventListener("submit", (e) => {
        e.preventDefault();
        carregarPagamentos();
    });
    $("btn-limpar-filtro").addEventListener("click", () => {
        $("filtro-contrato").value = "";
        carregarPagamentos();
    });

    $("btn-novo-pagamento").addEventListener("click", () => {
        abrirModal(
            "Registrar pagamento",
            [
                {
                    nome: "contratoId",
                    rotulo: "Número do contrato",
                    tipo: "number",
                    step: "1",
                    min: "1",
                    obrigatorio: true,
                    valor: $("filtro-contrato").value.trim(),
                },
                {
                    nome: "formaPagamento",
                    rotulo: "Forma de pagamento",
                    tipo: "select",
                    obrigatorio: true,
                    opcoes: FORMAS_PAGAMENTO.map((f) => ({ valor: f, rotulo: formatarFormaPagamento(f) })),
                },
            ],
            async (corpo, erro) => {
                const falha = validarNumeroContrato(corpo.contratoId);
                if (falha) {
                    showError(falha, erro);
                    throw new Error("validacao");
                }
                await PagamentoService.registrar(
                    { contratoId: corpo.contratoId, formaPagamento: corpo.formaPagamento },
                    { alvoErro: erro }
                );
                showToast("Pagamento registrado.", "ok");
                carregarPagamentos();
            },
            "Registrar"
        );
    });

    async function carregarCatalogo() {
        const tbP = $("tb-planos");
        const tbM = $("tb-modalidades");
        tbP.innerHTML = linhaVazia(5, "Carregando…");
        tbM.innerHTML = linhaVazia(3, "Carregando…");

        PlanoService.listar()
            .then((l) => {
                tbP.innerHTML = l.length
                    ? l.map((p) => `<tr>
              <td><strong>${esc(p.nome)}</strong></td>
              <td>${esc(formatarModalidades(p))}</td>
              <td>${moeda(p.valorMensal)}</td>
              <td>${badgeAtivo(p)}</td>
              <td><button class="btn btn--ghost btn--sm" data-detalhe-plano="${esc(p.id)}">Detalhes</button></td></tr>`).join("")
                    : linhaVazia(5, "Nenhum plano cadastrado.");
            })
            .catch(() => {
                tbP.innerHTML = linhaVazia(5, "Não foi possível carregar os planos.");
            });

        ModalidadeService.listar()
            .then((l) => {
                tbM.innerHTML = l.length
                    ? l.map((m) => `<tr>
              <td><strong>${esc(m.nome)}</strong></td>
              <td>${esc(m.descricao || "—")}</td>
              <td>${badgeAtivo(m)}</td></tr>`).join("")
                    : linhaVazia(3, "Nenhuma modalidade cadastrada.");
            })
            .catch(() => {
                tbM.innerHTML = linhaVazia(3, "Não foi possível carregar as modalidades.");
            });
    }

    $("tb-planos").addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-detalhe-plano]");
        if (!btn) return;
        abrirDetalhesPlano(btn.dataset.detalhePlano);
    });

    const carregarDados = configurarMeusDados({
        buscarPerfil: (opcoes) => FuncionarioService.buscarPorId(sessao.id, opcoes),
        atualizarPerfil: (dados, opcoes) => FuncionarioService.atualizar(sessao.id, dados, opcoes),
        camposSomenteLeitura: (perfil) => [
            ["perfil", "Perfil", perfil.perfil],
            ["admissao", "Data de admissão", formatarData(perfil.dataAdmissao)],
        ],
    });

    const carregadores = {
        alunos: carregarAlunos,
        contratos: carregarContratos,
        pagamentos: carregarPagamentos,
        catalogo: carregarCatalogo,
        dados: carregarDados,
        senha: () => {},
    };

    const abrirAba = configurarAbas((nome) => carregadores[nome]());
    $("btn-sair").addEventListener("click", logout);
    configurarAlterarSenha();

    abrirAba("alunos");
    carregarSaudacao((opcoes) => FuncionarioService.buscarPorId(sessao.id, opcoes), "Funcionário");
}
