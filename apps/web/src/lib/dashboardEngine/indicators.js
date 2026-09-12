/**
 * dashboardEngine/indicators.js
 * EPIC-DASH-001 — fórmulas oficiais dos indicadores executivos.
 *
 * Módulo PURO — zero IO. Recebe arrays JÁ FILTRADOS (ver filters.js) de
 * registros JÁ PERSISTIDOS e apenas soma/conta/agrupa — nunca inventa um
 * valor que não esteja já gravado em alguma coleção oficial. Fluxo de Caixa é
 * calculado reaproveitando a fórmula OFICIAL já existente em
 * `financialEngine` (nunca reimplementada aqui) — mesmo princípio de "não
 * duplicar regra" já aplicado em `competenciaOperacaoService` (reaproveita
 * `calcularResumo` de EPIC-FIN-004) e `pricingEngine` (reaproveita nada de
 * fora, mas é ele próprio a fonte única para precificação).
 *
 * IMPORTANTE — vocabulário de Competência: os 5 estados (`ESTADOS_COMPETENCIA`)
 * são importados de `@/lib/competenciaEngine` (leitura de um enum, zero IO,
 * zero execução de transição) — nunca redeclarados aqui, mesma disciplina de
 * "nunca duplicar vocabulário" já usada em `pricingEngine`/`propostasShared.js`.
 */

import { toNum } from './errorCodes.js';
import { somaCampo } from './filters.js';
import { ESTADOS_COMPETENCIA } from '@/lib/competenciaEngine';
import { calcFluxoCaixaMes, calcFluxoCaixaAcumulado } from '@/lib/financialEngine';

// ─── Constantes de negócio assumidas (documentadas — ajustáveis) ────────────
// Nenhuma delas "calcula" um valor financeiro; são limiares de alerta/UX.
export const LIMITE_DIAS_COMPETENCIA_ABERTA = 30;
export const LIMITE_DIAS_CONTRATO_VENCENDO = 30;

const PROPOSTAS_STATUS_ABERTAS = new Set(['rascunho', 'enviada', 'em_negociacao']);
// "Aprovada" e "Convertida" contam como ganhas — uma proposta convertida já
// passou necessariamente por "aprovada" antes de virar contrato.
const PROPOSTAS_STATUS_APROVADAS = new Set(['aprovada', 'convertida']);

// BUGFIX (2026-08-23, auditoria "bater dados do Dashboard com Leads/Propostas/
// Contratos" a pedido do usuário): `historica` (versão anterior substituída
// por um novo versionamento) e `processando_versionamento` (workflow de
// versionamento em andamento) são estados TÉCNICOS/internos — a mesma
// proposta comercial (mesmo negócio) fica temporariamente representada por 2
// registros (a versão antiga `historica` + a nova). Sem excluir esses 2
// status, `numeroPropostas`/`valorTotalProposto` contam o MESMO negócio 2x —
// exatamente o BUG-016 já corrigido em `lib/indicadoresComercial.js`
// (`indicadoresPropostas`, tela de Propostas) para `valorTotal`, mas nunca
// replicado aqui — o Dashboard ficou com o bug que a tela de Propostas já
// não tinha mais. Aplicado à função inteira (não só ao valor): "Nº
// Propostas"/"Taxa de Conversão" sofriam a mesma inflação do denominador.
const PROPOSTAS_STATUS_EXCLUIDOS_DA_CONTAGEM = new Set(['historica', 'processando_versionamento']);

// ─── Comercial ───────────────────────────────────────────────────────────────

export function indicadoresComercial(propostas = []) {
  const propostasReais = propostas.filter(p => !PROPOSTAS_STATUS_EXCLUIDOS_DA_CONTAGEM.has(p.status));
  const numeroPropostas = propostasReais.length;
  const propostasAbertas = propostasReais.filter(p => PROPOSTAS_STATUS_ABERTAS.has(p.status)).length;
  const propostasAprovadas = propostasReais.filter(p => PROPOSTAS_STATUS_APROVADAS.has(p.status)).length;
  const valorTotalProposto = somaCampo(propostasReais, 'valor_total');
  return {
    numeroPropostas,
    propostasAbertas,
    propostasAprovadas,
    taxaConversao: numeroPropostas > 0 ? propostasAprovadas / numeroPropostas : 0,
    valorTotalProposto,
    valorMedioProposta: numeroPropostas > 0 ? valorTotalProposto / numeroPropostas : 0,
  };
}

// ─── Contratos ───────────────────────────────────────────────────────────────

/**
 * `contratosEscopo` = contratos filtrados por centro de custo/status/contratoId
 * (visão "estado atual", sem recorte de período). `contratosNovos` = mesmo
 * universo já recortado por `vigencia_inicio` dentro do período selecionado
 * (ver `filters.filtrarContratosNovos`) — contagens de naturezas diferentes
 * do mesmo registro, não uma fórmula nova.
 */
/**
 * GL-003 (2026-08-24) — `contratosSaidas` adicionado para alimentar o card
 * "Carteira" (Ativos/Entradas/Saídas) do handoff sem alterar a assinatura
 * existente: `contratosSaidasNoPeriodo` é OPCIONAL (já filtrado por
 * `filtrarContratosSaidasNoPeriodo`) — quando omitido, o card fica sem esse
 * número em vez de quebrar quem já chama esta função com 2 argumentos.
 */
export function indicadoresContratos(contratosEscopo = [], contratosNovos = [], contratosSaidasNoPeriodo = []) {
  return {
    contratosAtivos: contratosEscopo.filter(c => c.status === 'vigente').length,
    contratosEncerrados: contratosEscopo.filter(c => c.status === 'encerrado').length,
    novosContratos: contratosNovos.length,
    contratosSaidas: contratosSaidasNoPeriodo.length,
  };
}

// ─── Competências ────────────────────────────────────────────────────────────

export function indicadoresCompetencias(competencias = []) {
  const contarPorStatus = (status) => competencias.filter(c => c.status === status).length;
  return {
    abertas: contarPorStatus(ESTADOS_COMPETENCIA.ABERTA),
    emApuracao: contarPorStatus(ESTADOS_COMPETENCIA.EM_APURACAO),
    fechadas: contarPorStatus(ESTADOS_COMPETENCIA.FECHADA),
    reabertas: contarPorStatus(ESTADOS_COMPETENCIA.REABERTA),
    canceladas: contarPorStatus(ESTADOS_COMPETENCIA.CANCELADA),
  };
}

// ─── Receita ─────────────────────────────────────────────────────────────────

/**
 * Interpretação adotada (documentada — decisão de apresentação, não de
 * cálculo): "Prevista" = tudo que está para ser recebido (`valor_receber`,
 * regime de competência em aberto); "Recebida" = o que já entrou de fato em
 * caixa (`total_recebido`, regime de caixa); "Realizada" = a parcela de
 * "Prevista" cuja Competência já está oficialmente FECHADA (já apurada e
 * congelada, independente de ter sido paga). Recebimentos sem
 * `competencia_id` (gerados fora do pipeline oficial, hoje inexistentes após
 * TASK-AUD-006) não entram em "Realizada".
 */
export function indicadoresReceita(recebimentos = [], idsCompetenciasFechadas = new Set()) {
  const prevista = somaCampo(recebimentos, 'valor_receber');
  const recebida = somaCampo(recebimentos, 'total_recebido');
  const realizada = recebimentos
    .filter(r => r.competencia_id && idsCompetenciasFechadas.has(r.competencia_id))
    .reduce((s, r) => s + toNum(r.valor_receber), 0);
  // GL-003 (2026-08-24) — "Exposição a receber" (handoff, Executivo/Hoje):
  // diferença entre dois somatórios já existentes (prevista − recebida),
  // mesmo padrão de `indicadoresPagamento.valorPendente`. Nunca negativa por
  // construção de negócio real (recebido não deveria superar o previsto),
  // mas protegida com `Math.max(0, …)` por segurança de apresentação.
  const pendente = Math.max(0, prevista - recebida);
  return { prevista, realizada, recebida, pendente };
}

// ─── Pagamento / Despesas / Adiantamentos ────────────────────────────────────

export function indicadoresPagamento(pagamentos = [], despesas = [], adiantamentos = []) {
  return {
    valorPago: somaCampo(pagamentos, 'total_pago'),
    valorPendente: somaCampo(pagamentos, 'saldo_pagar'),
    adiantamentos: somaCampo(adiantamentos, 'valor_adiantamento'),
    despesas: somaCampo(despesas, 'valor'),
  };
}

// ─── Margem ──────────────────────────────────────────────────────────────────

/**
 * Interpretação adotada (documentada): Margem Bruta = Receita Recebida (caixa)
 * − Valor Pago às cuidadoras (custo direto de mão de obra). Margem
 * Operacional = Margem Bruta − Despesas administrativas − Adiantamentos do
 * período. Nenhum destes números é recalculado a partir de atendimentos —
 * são somas de campos já persistidos em `recebimentos_clientes`/
 * `pagamentos_cuidadoras`/`despesas`/`adiantamentos`.
 */
export function indicadoresMargem({ receitaRecebida, valorPago, despesas, adiantamentos }) {
  const bruta = toNum(receitaRecebida) - toNum(valorPago);
  const operacional = bruta - toNum(despesas) - toNum(adiantamentos);
  return { bruta, operacional };
}

// ─── Séries mensais (gráficos) ───────────────────────────────────────────────

/** Gera os buckets de mês (mesKey 'MM/yyyy', label 'mmm/aa') entre duas datas, inclusive. */
export function gerarBucketsMensais(dataInicio, dataFim) {
  const ini = new Date(`${String(dataInicio).slice(0, 10)}T12:00:00`);
  const fim = new Date(`${String(dataFim).slice(0, 10)}T12:00:00`);
  if (isNaN(ini.getTime()) || isNaN(fim.getTime()) || fim < ini) return [];
  const meses = [];
  const cursor = new Date(ini.getFullYear(), ini.getMonth(), 1, 12);
  const limite = new Date(fim.getFullYear(), fim.getMonth(), 1, 12);
  const NOMES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  while (cursor <= limite) {
    const mm = String(cursor.getMonth() + 1).padStart(2, '0');
    const yyyy = cursor.getFullYear();
    meses.push({
      key: `${mm}/${yyyy}`,
      label: `${NOMES[cursor.getMonth()]}/${String(yyyy).slice(2)}`,
      ano: yyyy,
      mes: cursor.getMonth() + 1,
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return meses;
}

const chaveMes = (dataCampo) => {
  if (!dataCampo) return null;
  const d = new Date(dataCampo);
  if (isNaN(d.getTime())) return null;
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

/** Receita por mês — soma de `total_recebido`/`valor_receber` agrupada pelo bucket. */
export function serieReceitaPorMes(recebimentos, buckets) {
  return buckets.map(b => {
    const doMes = recebimentos.filter(r => chaveMes(r.data_criacao) === b.key);
    return { mes: b.label, previsto: somaCampo(doMes, 'valor_receber'), recebido: somaCampo(doMes, 'total_recebido') };
  });
}

/** Pagamento por mês — soma de `total_pago`/`saldo_pagar` agrupada pelo bucket. */
export function seriePagamentoPorMes(pagamentos, buckets) {
  return buckets.map(b => {
    const doMes = pagamentos.filter(p => chaveMes(p.data_criacao) === b.key);
    return { mes: b.label, pago: somaCampo(doMes, 'total_pago'), pendente: somaCampo(doMes, 'saldo_pagar') };
  });
}

/**
 * Fluxo de caixa por mês + acumulado — delega 100% a `calcFluxoCaixaMes`/
 * `calcFluxoCaixaAcumulado` (financialEngine, fórmula oficial já usada por
 * `useFluxoCaixa`/aba "Fluxo de Caixa" do Dashboard atual). O dashboardEngine
 * apenas agrupa os registros já filtrados em baldes de mês e repassa —
 * nenhuma soma de entrada/saída é reimplementada aqui.
 */
export function serieFluxoCaixaPorMes(recebimentos, pagamentos, adiantamentos, despesas, buckets) {
  const mensal = buckets.map(b => calcFluxoCaixaMes(
    recebimentos.filter(r => chaveMes(r.data_criacao) === b.key),
    pagamentos.filter(p => chaveMes(p.data_criacao) === b.key),
    adiantamentos.filter(a => chaveMes(a.data) === b.key),
    despesas.filter(d => chaveMes(d.data) === b.key),
    b.key,
    b.label,
  ));
  return { mensal, acumulado: calcFluxoCaixaAcumulado(mensal) };
}

/** Margem por mês — deriva de receita/pagamento/despesas já agrupados (mesma fórmula de `indicadoresMargem`). */
export function serieMargemPorMes(recebimentos, pagamentos, despesas, adiantamentos, buckets) {
  return buckets.map(b => {
    const rec = recebimentos.filter(r => chaveMes(r.data_criacao) === b.key);
    const pag = pagamentos.filter(p => chaveMes(p.data_criacao) === b.key);
    const desp = despesas.filter(d => chaveMes(d.data) === b.key);
    const adi = adiantamentos.filter(a => chaveMes(a.data) === b.key);
    const receitaRecebida = somaCampo(rec, 'total_recebido');
    const valorPago = somaCampo(pag, 'total_pago');
    const margem = indicadoresMargem({ receitaRecebida, valorPago, despesas: somaCampo(desp, 'valor'), adiantamentos: somaCampo(adi, 'valor_adiantamento') });
    return { mes: b.label, margemBruta: margem.bruta, margemOperacional: margem.operacional };
  });
}

/**
 * GL-003 (2026-08-24) — Receita RECONHECIDA por mês (distinta de "recebida"/
 * caixa, já coberta por `serieReceitaPorMes`). "Reconhecida" segue a MESMA
 * definição já adotada em `indicadoresReceita` (`realizada`): recebimentos
 * cujo `competencia_id` aponta para uma Competência já `FECHADA` — nunca
 * reimplementada, apenas agrupada por bucket de mês. Existe para alimentar o
 * gráfico "Receita prevista × reconhecida" do handoff sem usar "recebido"
 * (caixa) onde o rótulo diz "reconhecida" (competência apurada).
 */
export function serieReceitaRealizadaPorMes(recebimentos, buckets, idsCompetenciasFechadas = new Set()) {
  return buckets.map(b => {
    const doMes = recebimentos.filter(r => chaveMes(r.data_criacao) === b.key);
    const realizado = doMes
      .filter(r => r.competencia_id && idsCompetenciasFechadas.has(r.competencia_id))
      .reduce((s, r) => s + toNum(r.valor_receber), 0);
    return { mes: b.label, previsto: somaCampo(doMes, 'valor_receber'), reconhecido: realizado };
  });
}

/** Novos contratos por mês — contagem por `vigencia_inicio`. */
export function serieNovosContratosPorMes(contratos, buckets) {
  return buckets.map(b => ({
    mes: b.label,
    quantidade: contratos.filter(c => chaveMes(c.vigencia_inicio) === b.key).length,
  }));
}

/** Competências por status — contagem simples, vocabulário de `competenciaEngine`. */
export function serieCompetenciasPorStatus(competencias) {
  return Object.values(ESTADOS_COMPETENCIA).map(status => ({
    status,
    quantidade: competencias.filter(c => c.status === status).length,
  }));
}

/**
 * Conversão de propostas — contagem por status (para gráfico de funil/pizza).
 * BUGFIX (2026-08-23, mesma auditoria do bug acima): exclui `historica`/
 * `processando_versionamento` — sem isso, a fatia "historica" (rótulo cru,
 * sem tradução em `PIZZA_STATUS_LABEL`) aparecia na pizza como se fosse um
 * status real do funil comercial, contando o mesmo negócio 2x (a versão
 * antiga E a nova).
 */
export function serieConversaoPropostas(propostas) {
  const grupos = {};
  propostas
    .filter(p => !PROPOSTAS_STATUS_EXCLUIDOS_DA_CONTAGEM.has(p.status))
    .forEach(p => { grupos[p.status] = (grupos[p.status] || 0) + 1; });
  return Object.entries(grupos).map(([status, quantidade]) => ({ status, quantidade }));
}

// ─── Leads / CRM (EPIC-CRM-001) ──────────────────────────────────────────────
// Consome exclusivamente a coleção oficial `leads` (já buscada em lote pelo
// dashboardService) — nenhum cálculo comercial, nenhuma regra de Pipeline é
// reimplementada aqui: apenas contagem/agrupamento sobre o `status`/`origem`
// já gravados pelo `leadService` (mesmo princípio de "nunca duplicar regra"
// já aplicado a `indicadoresComercial`/`serieConversaoPropostas`).
const LEAD_STATUS_GANHO = 'ganho';
const LEAD_STATUS_PERDIDO = 'perdido';

/**
 * `leadsEscopo` = estado atual do funil (ver `filters.filtrarLeads`, sem
 * recorte de período) — usado para `totalLeads`. `leadsNovos` = leads que
 * entraram no funil dentro do período selecionado (ver `filtrarLeadsNovos`)
 * — usado para Ganhos/Perdidos/Taxa de Conversão/Tempo Médio. Interpretação
 * adotada (documentada, decisão de apresentação — não uma regra de negócio
 * nova): "Ganhos"/"Perdidos" contam os leads DO PERÍODO cujo status atual já
 * é `ganho`/`perdido`; Tempo Médio = média de dias entre
 * `data_primeiro_contato` e `data_ultimo_contato` para os leads do período
 * que já têm as duas datas preenchidas.
 */
export function indicadoresLeads(leadsEscopo = [], leadsNovos = []) {
  const ganhos = leadsNovos.filter(l => l.status === LEAD_STATUS_GANHO).length;
  const perdidos = leadsNovos.filter(l => l.status === LEAD_STATUS_PERDIDO).length;
  const denominadorConversao = ganhos + perdidos;

  const comDuasDatas = leadsNovos.filter(l => l.data_primeiro_contato && l.data_ultimo_contato);
  const tempoMedioDias = comDuasDatas.length > 0
    ? comDuasDatas.reduce((soma, l) => {
        const ini = new Date(`${String(l.data_primeiro_contato).slice(0, 10)}T12:00:00`);
        const fim = new Date(`${String(l.data_ultimo_contato).slice(0, 10)}T12:00:00`);
        if (isNaN(ini.getTime()) || isNaN(fim.getTime())) return soma;
        return soma + Math.max(0, Math.floor((fim.getTime() - ini.getTime()) / 86400000));
      }, 0) / comDuasDatas.length
    : 0;

  return {
    totalLeads: leadsEscopo.length,
    novosNoPeriodo: leadsNovos.length,
    ganhos,
    perdidos,
    taxaConversao: denominadorConversao > 0 ? ganhos / denominadorConversao : 0,
    tempoMedioDias,
  };
}

/**
 * GL-003 (2026-08-24) — Higiene de cadastro (bloco "Higiene de cadastro" do
 * handoff, Operacional). `semResponsavel`/`semOrigem` já existiam de forma
 * derivada (bucket `sem_responsavel`/`sem_origem` de `serieLeadsPor*`) — aqui
 * viram contagem direta pra não obrigar quem consome a re-somar um array.
 * `semClassificacao` é o único campo realmente NOVO: `l.temperatura` (string
 * livre, catálogo configurável — `services/leadService.js`) vazia/ausente
 * conta como "sem classificação". Não é o mesmo conceito de `status` (funil)
 * nem de `origem` — os 3 são dimensões de cadastro independentes.
 */
export function indicadoresHigieneLeads(leadsEscopo = []) {
  return {
    semResponsavel: leadsEscopo.filter(l => !l.responsavel_id).length,
    semOrigem: leadsEscopo.filter(l => !l.origem).length,
    semClassificacao: leadsEscopo.filter(l => !l.temperatura).length,
  };
}

/** Leads por origem — contagem simples sobre o funil atual (`leadsEscopo`). */
export function serieLeadsPorOrigem(leadsEscopo = []) {
  const grupos = {};
  leadsEscopo.forEach(l => { const k = l.origem || 'sem_origem'; grupos[k] = (grupos[k] || 0) + 1; });
  return Object.entries(grupos).map(([origem, quantidade]) => ({ origem, quantidade }));
}

/** Leads por responsável — contagem simples sobre o funil atual (`leadsEscopo`). */
export function serieLeadsPorResponsavel(leadsEscopo = []) {
  const grupos = {};
  leadsEscopo.forEach(l => { const k = l.responsavel_id || 'sem_responsavel'; grupos[k] = (grupos[k] || 0) + 1; });
  return Object.entries(grupos).map(([responsavel, quantidade]) => ({ responsavel, quantidade }));
}

/** Pipeline — contagem por status do Pipeline Comercial oficial (`leadsEscopo`). */
export function serieLeadsPipeline(leadsEscopo = []) {
  const grupos = {};
  leadsEscopo.forEach(l => { const k = l.status || 'sem_status'; grupos[k] = (grupos[k] || 0) + 1; });
  return Object.entries(grupos).map(([status, quantidade]) => ({ status, quantidade }));
}
