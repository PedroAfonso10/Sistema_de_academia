import { logout, requireAuth } from "../core/auth.storage.js";
import { FORMAS_PAGAMENTO } from "../core/config.js";
import { MSG_SENHA, NOME_MAX, corpoNovoContrato } from "../domain/constants.js";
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
    validarModalidade,
    validarNumeroContrato,
    validarPlano,
} from "../domain/validators.js";
import { AlunoService } from "../services/aluno.service.js";
import { AuthService } from "../services/auth.service.js";
import { ContratoService } from "../services/contrato.service.js";
import { FuncionarioService } from "../services/funcionario.service.js";
import { ModalidadeService } from "../services/modalidade.service.js";
import { PagamentoService } from "../services/pagamento.service.js";
import { PlanoService } from "../services/plano.service.js";
import { carregarSaudacao, configurarAlterarSenha, configurarMeusDados } from "../ui/account.ui.js";
import { criarGerenciadorCrud } from "../ui/crud-table.js";
import { abrirDetalhesContrato, abrirDetalhesPlano } from "../ui/details.ui.js";
import { $, badgeAtivo, badgeSituacao, esc } from "../ui/dom.js";
import { showError, showToast } from "../ui/feedback.js";
import { CAMPOS_CONTA, CAMPOS_NOVA_PESSOA, CAMPOS_PESSOA } from "../ui/form.js";
import { abrirModal } from "../ui/modal.js";
import { configurarAbas } from "../ui/tabs.js";

const sessao = requireAuth(["ADMIN"]);
if (sessao) {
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

    const CAMPOS_PLANO = async (p = {}) => {
        const vinculadas = (p.modalidades || []).map((m) => m.id);
        const modalidades = (await ModalidadeService.listar())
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

    function acaoConta() {
        return {
            acao: "conta",
            rotulo: "Conta de acesso",
            visivel: ativo,
            executar: async (o) => {
                abrirModal(`Conta de acesso — ${o.nome || `#${o.id}`}`, CAMPOS_CONTA, async (corpo, erro) => {
                    if (!senhaValida(corpo.senha)) {
                        showError(MSG_SENHA, erro);
                        throw new Error("validacao");
                    }
                    await AuthService.definirSenhaConta(o.id, corpo.senha, { alvoErro: erro });
                    showToast("Conta atualizada.", "ok");
                });
            },
        };
    }

    const gerenciadores = {};

    gerenciadores.funcionarios = criarGerenciadorCrud({
        aba: "funcionarios",
        titulo: "Funcionários",
        vazio: "Nenhum funcionário cadastrado.",
        comInativos: true,
        busca: ["nome", "email", "perfil"],
        listar: (inativos) => FuncionarioService.listar(inativos),
        colunas: [
            { rotulo: "Nome", render: (o) => `<strong>${esc(o.nome)}</strong>` },
            { rotulo: "E-mail", render: (o) => esc(o.email) },
            { rotulo: "Perfil", render: (o) => esc(o.perfil) },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: {
            botao: "Cadastrar funcionário",
            campos: CAMPOS_NOVO_FUNCIONARIO,
            validar: (c) => validarDadosCadastroPessoa(c, { exigirSenha: true }) || (!c.perfil ? "Selecione o perfil." : null),
            sucesso: "Funcionário cadastrado.",
            executar: (corpo, erro) => FuncionarioService.cadastrar(corpo, { alvoErro: erro }),
        },
        editar: {
            buscar: (id) => FuncionarioService.buscarPorId(id),
            campos: CAMPOS_PESSOA,
            validar: validarDadosAtualizacaoPessoa,
            salvar: (id, corpo, erro) => FuncionarioService.atualizar(id, corpo, { alvoErro: erro }),
        },
        alternar: {
            ativar: (id) => FuncionarioService.ativar(id),
            desativar: (id) => FuncionarioService.desativar(id),
            protegido: (o) => o.id === sessao.id,
        },
        extras: [acaoConta()],
    });

    gerenciadores.alunos = criarGerenciadorCrud({
        aba: "alunos",
        titulo: "Alunos",
        vazio: "Nenhum aluno cadastrado.",
        comInativos: true,
        busca: ["nome", "email", "cpf", "matricula"],
        listar: (inativos) => AlunoService.listar(inativos),
        colunas: [
            { rotulo: "Nome", render: (o) => `<strong>${esc(o.nome)}</strong>` },
            { rotulo: "E-mail", render: (o) => esc(o.email) },
            { rotulo: "Matrícula", render: (o) => esc(o.matricula || "—") },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: {
            botao: "Cadastrar aluno",
            campos: CAMPOS_NOVA_PESSOA,
            validar: (c) => validarDadosCadastroPessoa(c, { exigirSenha: true }),
            sucesso: "Aluno cadastrado.",
            executar: async (corpo, erro) => {
                const { senha, ...semSenha } = corpo;
                const criado = await AlunoService.cadastrar(semSenha, { alvoErro: erro });
                try {
                    await AuthService.definirSenhaConta(criado.id, senha, { silencioso: true });
                    return null;
                } catch (e) {
                    return { aviso: `Cadastrado, mas a senha não foi salva: ${e.message} Use "Conta de acesso".` };
                }
            },
        },
        editar: {
            buscar: (id) => AlunoService.buscarPorId(id),
            campos: CAMPOS_PESSOA,
            validar: validarDadosAtualizacaoPessoa,
            salvar: (id, corpo, erro) => AlunoService.atualizar(id, corpo, { alvoErro: erro }),
        },
        alternar: {
            ativar: (id) => AlunoService.ativar(id),
            desativar: (id) => AlunoService.desativar(id),
        },
        extras: [acaoConta()],
    });

    gerenciadores.modalidades = criarGerenciadorCrud({
        aba: "modalidades",
        titulo: "Modalidades",
        vazio: "Nenhuma modalidade cadastrada.",
        busca: ["nome", "descricao"],
        listar: () => ModalidadeService.listar(),
        colunas: [
            { rotulo: "Nome", render: (o) => `<strong>${esc(o.nome)}</strong>` },
            { rotulo: "Descrição", render: (o) => esc(o.descricao || "—") },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: {
            botao: "Nova modalidade",
            campos: () => CAMPOS_MODALIDADE(),
            validar: validarModalidade,
            sucesso: "Modalidade criada.",
            executar: (corpo, erro) => ModalidadeService.criar(corpo, { alvoErro: erro }),
        },
        editar: {
            buscar: (id) => ModalidadeService.buscarPorId(id),
            campos: CAMPOS_MODALIDADE,
            validar: validarModalidade,
            salvar: (id, corpo, erro) => ModalidadeService.atualizar(id, corpo, { alvoErro: erro }),
        },
        alternar: {
            ativar: (id) => ModalidadeService.ativar(id),
            desativar: (id) => ModalidadeService.desativar(id),
        },
    });

    gerenciadores.planos = criarGerenciadorCrud({
        aba: "planos",
        titulo: "Planos",
        vazio: "Nenhum plano cadastrado.",
        busca: ["nome"],
        listar: () => PlanoService.listar(),
        colunas: [
            { rotulo: "Nome", render: (o) => `<strong>${esc(o.nome)}</strong>` },
            { rotulo: "Modalidades", render: (o) => esc(formatarModalidades(o)) },
            { rotulo: "Valor", render: (o) => moeda(o.valorMensal) },
            { rotulo: "Duração", render: (o) => (o.duracaoMeses ? `${esc(o.duracaoMeses)} meses` : "—") },
            { rotulo: "Situação", render: badgeAtivo },
        ],
        criar: {
            botao: "Novo plano",
            campos: CAMPOS_PLANO,
            validar: validarPlano,
            sucesso: "Plano criado.",
            executar: (corpo, erro) => PlanoService.criar(corpo, { alvoErro: erro }),
        },
        editar: {
            buscar: (id) => PlanoService.buscarPorId(id),
            campos: CAMPOS_PLANO,
            validar: validarPlano,
            salvar: (id, corpo, erro) => PlanoService.atualizar(id, corpo, { alvoErro: erro }),
        },
        alternar: {
            ativar: (id) => PlanoService.ativar(id),
            desativar: (id) => PlanoService.desativar(id),
        },
        extras: [{
            acao: "detalhes",
            rotulo: "Detalhes",
            executar: (o) => abrirDetalhesPlano(o.id),
        }],
    });

    gerenciadores.contratos = criarGerenciadorCrud({
        aba: "contratos",
        titulo: "Contratos",
        vazio: "Nenhum contrato registrado.",
        busca: ["id", "nomeAluno", "nomePlano", "matricula", "statusContrato"],
        listar: () => ContratoService.listar(),
        colunas: [
            { rotulo: "#", render: (o) => esc(o.id) },
            { rotulo: "Aluno", render: (o) => esc(o.nomeAluno || "—") },
            { rotulo: "Plano", render: (o) => esc(o.nomePlano || "—") },
            { rotulo: "Início", render: (o) => formatarData(o.dataInicio) },
            { rotulo: "Fim", render: (o) => formatarData(o.dataFim) },
            { rotulo: "Situação", render: (o) => badgeSituacao(o.statusContrato) },
        ],
        criar: {
            botao: "Novo contrato",
            sucesso: "Contrato criado.",
            executar: (c, erro) => ContratoService.criar(corpoNovoContrato(c.alunoId, c.planoId), { alvoErro: erro }),
            campos: async () => {
                const [alunos, planos] = await Promise.all([
                    AlunoService.listar(false),
                    PlanoService.listar(),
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
                        await ContratoService.cancelar(o.id);
                        showToast("Contrato cancelado.", "ok");
                        recarregar();
                    } catch {
                        btn.disabled = false;
                    }
                },
            },
        ],
    });

    gerenciadores.pagamentos = criarGerenciadorCrud({
        aba: "pagamentos",
        titulo: "Pagamentos",
        vazio: "Nenhum pagamento registrado.",
        filtroContrato: true,
        listar: (_, contratoId) => PagamentoService.listar(contratoId),
        colunas: [
            { rotulo: "Contrato", render: (o) => esc(o.contratoId) },
            { rotulo: "Data", render: (o) => formatarData(o.dataPagamento) },
            { rotulo: "Valor", render: (o) => moeda(o.valorPagamento) },
            { rotulo: "Forma", render: (o) => esc(formatarFormaPagamento(o.formaPagamento)) },
            { rotulo: "Situação", render: () => badgeSituacao("REGISTRADO") },
        ],
        criar: {
            botao: "Registrar pagamento",
            sucesso: "Pagamento registrado.",
            validar: (c) => validarNumeroContrato(c.contratoId),
            executar: (c, erro) => PagamentoService.registrar(
                { contratoId: c.contratoId, formaPagamento: c.formaPagamento },
                { alvoErro: erro }
            ),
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

    const carregarDados = configurarMeusDados({
        buscarPerfil: (opcoes) => FuncionarioService.buscarPorId(sessao.id, opcoes),
        atualizarPerfil: (dados, opcoes) => FuncionarioService.atualizar(sessao.id, dados, opcoes),
        camposSomenteLeitura: (perfil) => [
            ["perfil", "Perfil", perfil.perfil],
            ["admissao", "Data de admissão", formatarData(perfil.dataAdmissao)],
        ],
    });

    const abrirAba = configurarAbas((nome) => {
        if (gerenciadores[nome]) gerenciadores[nome].carregar();
        else if (nome === "dados") carregarDados();
    });

    $("btn-sair").addEventListener("click", logout);
    configurarAlterarSenha();

    abrirAba("funcionarios");
    carregarSaudacao((opcoes) => FuncionarioService.buscarPorId(sessao.id, opcoes), "Administrador");
}
