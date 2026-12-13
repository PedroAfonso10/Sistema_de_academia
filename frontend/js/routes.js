/* Configuração central da API. Carregue ANTES de api.js. */
const API_BASE_URL = "http://localhost:8080";

const ROUTES = {
    auth: {
        login: `${API_BASE_URL}/auth/login`,
        senha: `${API_BASE_URL}/auth/senha`,
        conta: (pessoaId) => `${API_BASE_URL}/auth/contas/${pessoaId}`,
    },

    alunos: {
        autocadastro: `${API_BASE_URL}/alunos/autocadastro`,
        cadastros: `${API_BASE_URL}/alunos/cadastros`,
        listar: `${API_BASE_URL}/alunos`,
        todos: `${API_BASE_URL}/alunos/todos`,
        porId: (id) => `${API_BASE_URL}/alunos/${id}`,
        reativar: (id) => `${API_BASE_URL}/alunos/${id}/reativar`,
        desativar: (id) => `${API_BASE_URL}/alunos/${id}/desativar`,
    },

    funcionarios: {
        cadastros: `${API_BASE_URL}/funcionarios/cadastros`,
        listar: `${API_BASE_URL}/funcionarios`,
        todos: `${API_BASE_URL}/funcionarios/todos`,
        porId: (id) => `${API_BASE_URL}/funcionarios/${id}`,
        reativar: (id) => `${API_BASE_URL}/funcionarios/${id}/reativar`,
        desativar: (id) => `${API_BASE_URL}/funcionarios/${id}/desativar`,
    },

    modalidades: {
        base: `${API_BASE_URL}/v1/modalidades`,
        porId: (id) => `${API_BASE_URL}/v1/modalidades/${id}`,
        ativar: (id) => `${API_BASE_URL}/v1/modalidades/${id}/ativar`,
        desativar: (id) => `${API_BASE_URL}/v1/modalidades/${id}/desativar`,
    },

    planos: {
        base: `${API_BASE_URL}/v1/planos`,
        porId: (id) => `${API_BASE_URL}/v1/planos/${id}`,
        ativar: (id) => `${API_BASE_URL}/v1/planos/${id}/ativar`,
        desativar: (id) => `${API_BASE_URL}/v1/planos/${id}/desativar`,
    },

    contratos: {
        base: `${API_BASE_URL}/v1/contratos`,
        porId: (id) => `${API_BASE_URL}/v1/contratos/${id}`,
        cancelar: (id) => `${API_BASE_URL}/v1/contratos/${id}/cancelar`,
    },

    pagamentos: {
        base: `${API_BASE_URL}/v1/pagamentos`,
        porContrato: (contratoId) => `${API_BASE_URL}/v1/pagamentos/contrato/${contratoId}`,
    },
};

const PAGINAS_POR_PAPEL = {
    ALUNO: "aluno.html",
    FUNCIONARIO: "funcionario.html",
    ADMIN: "admin.html",
};

const FORMAS_PAGAMENTO = ["PIX", "CARTAO", "BOLETO", "DINHEIRO"];
const TIPOS_INICIO_CONTRATO = ["IMEDIATO", "PROXIMO_MES"];
