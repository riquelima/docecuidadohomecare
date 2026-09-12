/**
 * lib/dashboardGL003/funilComercial.js — GL-003 (2026-08-24).
 *
 * Funil comercial do Dashboard Operacional (handoff §2/§5/§6). O handoff
 * assumia `SOURCE NOT MAPPED` para "quantidade por estágio" — auditoria
 * encontrou a fonte real: `dashboardEngine.serieLeadsPipeline(leadsEscopo)`
 * já conta leads por `status` usando o Pipeline Comercial OFICIAL de 8
 * estados (`lib/leadEngine/index.js`, `STATUS_LEAD` — PIPELINE_COMERCIAL.md
 * v2.0.0). Por isso este funil é IMPLEMENTADO PROPORCIONAL (larguras reais),
 * não placeholder — upgrade sobre a expectativa original do handoff, usando
 * o vocabulário REAL do produto (não os nomes aspiracionais do protótipo,
 * como "Pré-triagem", que não existem no sistema).
 *
 * `perdido`/`cancelado` são estados TERMINAIS (não fazem parte do fluxo
 * sequencial de avanço) — tratados como nota lateral, exatamente como o
 * handoff pede ("Perdido/cancelado como nota lateral, não como etapa do
 * fluxo linear").
 */
import { STATUS_LEAD } from '@/lib/leadEngine/index.js';

/** Sequência linear real (exclui os 2 estados terminais). */
const SEQUENCIA_FUNIL = Object.freeze([
  STATUS_LEAD.NOVO_LEAD,
  STATUS_LEAD.CONTATO_INICIAL,
  STATUS_LEAD.ESTUDO_COMERCIAL,
  STATUS_LEAD.PROPOSTA_ENVIADA,
  STATUS_LEAD.NEGOCIACAO,
  STATUS_LEAD.GANHO,
]);

const LABEL_ESTAGIO = Object.freeze({
  [STATUS_LEAD.NOVO_LEAD]: 'Novo Lead',
  [STATUS_LEAD.CONTATO_INICIAL]: 'Contato Inicial',
  [STATUS_LEAD.ESTUDO_COMERCIAL]: 'Estudo Comercial',
  [STATUS_LEAD.PROPOSTA_ENVIADA]: 'Proposta Enviada',
  [STATUS_LEAD.NEGOCIACAO]: 'Negociação',
  [STATUS_LEAD.GANHO]: 'Ganho',
});

const TERMINAIS = new Set([STATUS_LEAD.PERDIDO, STATUS_LEAD.CANCELADO]);

/**
 * DASHBOARD EXPERIENCE REFINEMENT (2026-08-24) — correção de completude: a
 * coleção real de Leads também carrega `sem_status` e 13 códigos "legados"
 * da Jornada Comercial de 16 etapas (ex.: `proposta_aceita`,
 * `visita_agendada` — ver comentário sobre `dadosLeadsPipeline` em
 * `DashboardPage.jsx`), que NÃO pertencem aos 6 estágios oficiais acima. A
 * v1 deste módulo (GL-003) ignorava esses leads silenciosamente — perda real
 * de dado, contra a regra "nenhuma métrica inventada/omitida" desta missão.
 * Agora todo lead cujo status não é um dos 6 oficiais nem um dos 2 terminais
 * (perdido/cancelado) cai no bucket agregador "Outros" — nenhum lead real
 * desaparece do funil.
 *
 * @param {Array<{status:string, quantidade:number}>} serieLeadsPipeline
 * @returns {{ etapas: Array<{status,label,quantidade,pct}>, emAndamento: number, perdidoCancelado: number, outros: number, totalReconciliado: number }}
 */
export function montarFunilComercial(serieLeadsPipeline = []) {
  const porStatus = new Map(serieLeadsPipeline.map(s => [s.status, s.quantidade]));
  const etapasBrutas = SEQUENCIA_FUNIL.map(status => ({
    status,
    label: LABEL_ESTAGIO[status],
    quantidade: porStatus.get(status) || 0,
  }));

  // Bucket "Outros" — soma de qualquer status presente na série real que não
  // seja um dos 6 oficiais nem um dos 2 terminais. Mantém o funil íntegro
  // (soma das etapas + outros + terminais === total real de leads).
  const outros = serieLeadsPipeline
    .filter(s => !SEQUENCIA_FUNIL.includes(s.status) && !TERMINAIS.has(s.status))
    .reduce((soma, s) => soma + (s.quantidade || 0), 0);

  const etapasComOutros = outros > 0
    ? [...etapasBrutas, { status: 'outros', label: 'Outros', quantidade: outros }]
    : etapasBrutas;

  const maiorEtapa = Math.max(1, ...etapasComOutros.map(e => e.quantidade));
  const etapas = etapasComOutros.map(e => ({ ...e, pct: Math.round((e.quantidade / maiorEtapa) * 100) }));

  // "Em andamento" = tudo que ainda não chegou a Ganho/Perdido/Cancelado —
  // mesmo critério que `indicadoresLeads.totalLeads` usa implicitamente,
  // aqui restrito às etapas do funil (exclui os 3 estados de saída) + Outros.
  const emAndamento = etapas
    .filter(e => e.status !== STATUS_LEAD.GANHO)
    .reduce((s, e) => s + e.quantidade, 0);

  const perdidoCancelado = (porStatus.get(STATUS_LEAD.PERDIDO) || 0) + (porStatus.get(STATUS_LEAD.CANCELADO) || 0);

  // Reconciliação — soma de TUDO que entrou (usada só para auditoria/teste;
  // deve sempre bater com a soma de `serieLeadsPipeline`, nenhum lead perdido).
  const totalReconciliado = etapas.reduce((s, e) => s + e.quantidade, 0) + perdidoCancelado;

  return { etapas, emAndamento, perdidoCancelado, outros, totalReconciliado };
}
