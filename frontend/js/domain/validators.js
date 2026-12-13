import {
    EMAIL_MAX,
    MSG_SENHA,
    NOME_MAX,
    NOME_MIN_ATUALIZACAO,
    REGEX_EMAIL,
    SENHA_MAX,
    SENHA_MIN,
} from "./constants.js";
import { dataHojeLocalIso, limparCpf } from "./formatters.js";

/** Valida comprimento de senha conforme CriarContaRequestDTO e AlterarSenhaRequestDTO. */
export function senhaValida(senha) {
    return typeof senha === "string" && senha.length >= SENHA_MIN && senha.length <= SENHA_MAX;
}

/** Valida campos de cadastro de pessoa (AlunoRequestDTO / FuncionarioRequestDTO). */
export function validarDadosCadastroPessoa(dados, opcoes = {}) {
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

/** Valida atualização de pessoa (PessoaAtualizarRequestDTO). */
export function validarDadosAtualizacaoPessoa(dados) {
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

/** Valida criação/edição de modalidade. */
export function validarModalidade(dados) {
    if (!dados.nome) return "Informe o nome da modalidade.";
    if (dados.nome.length > NOME_MAX) return `O nome deve ter no máximo ${NOME_MAX} caracteres.`;
    if (!dados.descricao) return "Informe a descrição da modalidade.";
    return null;
}

/** Valida criação/edição de plano. */
export function validarPlano(dados) {
    if (!dados.nome) return "Informe o nome do plano.";
    if (dados.nome.length > NOME_MAX) return `O nome deve ter no máximo ${NOME_MAX} caracteres.`;
    if (!Number.isFinite(dados.valorMensal) || dados.valorMensal <= 0) {
        return "O valor mensal deve ser maior que zero.";
    }
    if (Math.round(dados.valorMensal * 100) !== dados.valorMensal * 100) {
        return "O valor mensal deve ter no máximo 2 casas decimais.";
    }
    if (!Number.isInteger(dados.duracaoMeses) || dados.duracaoMeses < 1) {
        return "A duração deve ser de pelo menos 1 mês.";
    }
    if (!Array.isArray(dados.modalidadeIds) || !dados.modalidadeIds.length) {
        return "Selecione ao menos uma modalidade.";
    }
    return null;
}

/** Valida identificador numérico de contrato para filtros e pagamentos. */
export function validarNumeroContrato(valor) {
    if (!Number.isInteger(valor) || valor < 1) {
        return "Informe um número de contrato válido.";
    }
    return null;
}
