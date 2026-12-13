/**
 * Constantes de validação e rótulos de domínio alinhados aos DTOs do backend.
 */
export const SENHA_MIN = 6;
export const SENHA_MAX = 72;
export const NOME_MAX = 100;
export const NOME_MIN_ATUALIZACAO = 3;
export const EMAIL_MAX = 100;
export const MSG_SENHA = `A senha deve ter entre ${SENHA_MIN} e ${SENHA_MAX} caracteres.`;
export const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ROTULOS_FORMA_PAGAMENTO = {
    PIX: "Pix",
    CARTAO: "Cartão",
    BOLETO: "Boleto",
    DINHEIRO: "Dinheiro",
};

/** Constrói payload de criação de contrato (ContratoRequestDTO). */
export const corpoNovoContrato = (alunoId, planoId, tipoInicioContrato = "IMEDIATO") => ({
    alunoId,
    planoId,
    tipoInicioContrato,
});

/** Constrói payload de alteração da própria senha (AlterarSenhaRequestDTO). */
export const corpoAlterarSenha = (senhaAtual, novaSenha) => ({
    senhaAtual,
    novaSenha,
});
