import { ativo, formatarData, formatarFormaPagamento, moeda } from "../domain/formatters.js";
import { ContratoService } from "../services/contrato.service.js";
import { PagamentoService } from "../services/pagamento.service.js";
import { PlanoService } from "../services/plano.service.js";
import { abrirModalDetalhes } from "./modal.js";

/** Abre modal com os detalhes completos de um contrato e seus pagamentos. */
export async function abrirDetalhesContrato(contratoId) {
    try {
        const [contrato, pagamentos] = await Promise.all([
            ContratoService.buscarPorId(contratoId),
            PagamentoService.listarPorContrato(contratoId),
        ]);

        abrirModalDetalhes(`Contrato #${contrato.id}`, [
            {
                subtitulo: "Dados do contrato",
                itens: [
                    { rotulo: "Aluno", valor: contrato.nomeAluno },
                    { rotulo: "Matrícula", valor: contrato.matricula },
                    { rotulo: "Plano", valor: contrato.nomePlano },
                    { rotulo: "Valor contratado", valor: moeda(contrato.valorContratado) },
                    { rotulo: "Início", valor: formatarData(contrato.dataInicio) },
                    { rotulo: "Fim", valor: formatarData(contrato.dataFim) },
                    { rotulo: "Situação", valor: contrato.statusContrato, badge: true },
                ],
            },
            {
                subtitulo: "Pagamentos do contrato",
                tabela: {
                    colunas: ["Data", "Valor", "Forma", "Situação"],
                    linhas: pagamentos.map((p) => [
                        formatarData(p.dataPagamento),
                        moeda(p.valorPagamento),
                        formatarFormaPagamento(p.formaPagamento),
                        { badge: "REGISTRADO" },
                    ]),
                    vazio: "Nenhum pagamento registrado neste contrato.",
                },
            },
        ]);
    } catch {
        /* erro exibido pelo manipulador HTTP */
    }
}

/** Abre modal com as informações detalhadas de um plano e suas modalidades. */
export async function abrirDetalhesPlano(planoId) {
    try {
        const plano = await PlanoService.buscarPorId(planoId);
        const modalidades = Array.isArray(plano.modalidades) ? plano.modalidades : [];

        abrirModalDetalhes(plano.nome || `Plano #${plano.id}`, [
            {
                subtitulo: "Informações do plano",
                itens: [
                    { rotulo: "Valor mensal", valor: moeda(plano.valorMensal) },
                    { rotulo: "Duração", valor: plano.duracaoMeses ? `${plano.duracaoMeses} meses` : "—" },
                    { rotulo: "Situação", valor: ativo(plano) ? "Ativo" : "Inativo", badge: true },
                ],
            },
            {
                subtitulo: "Modalidades incluídas",
                tabela: {
                    colunas: ["Modalidade", "Descrição", "Situação"],
                    linhas: modalidades.map((m) => [
                        m.nome,
                        m.descricao,
                        { badge: ativo(m) ? "Ativo" : "Inativo" },
                    ]),
                    vazio: "Nenhuma modalidade vinculada a este plano.",
                },
            },
        ]);
    } catch {
        /* erro exibido pelo manipulador HTTP */
    }
}
