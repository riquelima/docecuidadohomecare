/**
 * indicadoresComercial.js
 * TASK-HML-007+ — Cálculo puro dos indicadores contextuais de cada módulo
 * Comercial (Leads, Propostas e, futuramente, Estudos Comerciais/Contratos —
 * ver ROADMAP: páginas de listagem desses 2 módulos ainda não existem).
 *
 * Módulo PURO — zero IO, zero React. Recebe os registros já carregados pela
 * página (mesma fonte única já usada por Kanban/Lista/filtros) e devolve uma
 * lista de descritores prontos para `IndicadoresModulo`/`IndicatorCard`.
 *
 * Extensão futura (tempo médio por etapa, valor por etapa, taxa de conversão
 * específica): acrescentar mais um objeto no array retornado — nunca exige
 * mudar a UI (`IndicadoresModulo`) nem o componente visual (`IndicatorCard`).
 *
 * `icone` (2026-08-02, a pedido do usuário — achado do print das telas de
 * Leads/Propostas/Contratos: "só 1 dos N cards tem ícone, o conjunto fica
 * desbalanceado"): todo descritor abaixo passa a ter um `icone` (nome de
 * componente de `lucide-react`, mesmo mecanismo que `IndicatorCard` já usava
 * só para "Taxa de Conversão"/"Valor Total" — `Icons[icone]`, nada novo).
 * Vocabulário reaproveitado nos 3 módulos para leitura consistente:
 * `CheckCircle2` = estado "ganho"/positivo, `XCircle` = estado "perdido"/
 * negativo, `Pencil` = rascunho — os mesmos 3 ícones significam a mesma
 * coisa em Leads, Propostas e Contratos. Nenhum valor/cor/tom/cálculo foi
 * alterado — só o campo `icone` foi adicionado onde faltava.
 */

import { formatCurrency } from '@/lib/formatters';

/** Indicadores do pipeline de Leads (módulo Leads). */
export function indicadoresLeads(leads = []) {
  const total = leads.length;
  const ganhos = leads.filter(l => l.status === 'ganho').length;
  const perdidos = leads.filter(l => l.status === 'perdido').length;
  // Taxa de Conversão = Leads Ganhos / Entrada de Leads (todos os leads, em
  // qualquer estágio) — pedido do usuário: não considerar só os fechados
  // (ganhos+perdidos) como base, e sim o total de entrada no pipeline.
  const taxaConversao = total > 0 ? (ganhos / total) * 100 : 0;

  // "Total de Leads" = Limpar Filtros (2026-08-23, pedido do usuário): sem
  // `filtro` (não mapeia pra 1 status), mas com `resetar: true` — clicar
  // limpa TODOS os filtros da página, não só o Status (mesmo botão do
  // header, gatilho a mais). "Taxa de Conversão" ganha `tooltip` com a
  // conta já resolvida (pedido do usuário: "mostrar a conta que calcula o
  // valor") — mesma fórmula do comentário acima (ganhos / total de entrada).
  const tooltipTaxa = total > 0
    ? `${ganhos} ganho${ganhos === 1 ? '' : 's'} ÷ ${total} lead${total === 1 ? '' : 's'} × 100 = ${taxaConversao.toFixed(1)}%`
    : 'Sem leads cadastrados ainda.';

  return [
    { key: 'total', label: 'Total de Leads', valor: total, icone: 'Users2', resetar: true },
    { key: 'ganhos', label: 'Ganhos', valor: ganhos, tom: 'positivo', icone: 'CheckCircle2', filtro: 'ganho' },
    { key: 'perdidos', label: 'Perdidos', valor: perdidos, tom: 'negativo', icone: 'XCircle', filtro: 'perdido' },
    { key: 'taxa_conversao', label: 'Taxa de Conversão', valor: taxaConversao, valorFormatado: `${taxaConversao.toFixed(1)}%`, icone: 'TrendingUp', tooltip: tooltipTaxa },
  ];
}

/**
 * Indicadores de Propostas (módulo Propostas): status + valor financeiro.
 *
 * BUG-016 (homologação TASK-HML-007): "Valor Total" somava TODAS as
 * propostas retornadas, incluindo versões `historica` (V1 substituída por um
 * versionamento) e `processando_versionamento` (workflow em andamento, valor
 * ainda não confirmado). Como V1 e V2 do mesmo `numero_proposta` convivem na
 * listagem, isso dobrava o valor do mesmo negócio. Correção: o KPI
 * financeiro considera só a versão vigente de cada proposta.
 */
export function indicadoresPropostas(propostas = []) {
  const porStatus = (status) => propostas.filter(p => p.status === status).length;
  const EXCLUIDOS_DO_VALOR_TOTAL = new Set(['historica', 'processando_versionamento']);
  const valorTotal = propostas
    .filter(p => !EXCLUIDOS_DO_VALOR_TOTAL.has(p.status))
    .reduce((acc, p) => acc + (Number(p.valor_total) || 0), 0);

  return [
    // `valor_total` sem `filtro`: soma financeira, não mapeia pra um único
    // status — permanece informativo (clique-para-filtrar, 2026-08-23).
    { key: 'rascunho', label: 'Rascunho', valor: porStatus('rascunho'), icone: 'Pencil', filtro: 'rascunho' },
    { key: 'enviada', label: 'Enviadas', valor: porStatus('enviada'), icone: 'Send', filtro: 'enviada' },
    { key: 'negociacao', label: 'Em Negociação', valor: porStatus('em_negociacao'), icone: 'Handshake', filtro: 'em_negociacao' },
    { key: 'ganha', label: 'Ganhas', valor: porStatus('aprovada'), tom: 'positivo', icone: 'CheckCircle2', filtro: 'aprovada' },
    { key: 'perdida', label: 'Perdidas', valor: porStatus('rejeitada'), tom: 'negativo', icone: 'XCircle', filtro: 'rejeitada' },
    { key: 'valor_total', label: 'Valor Total', valor: valorTotal, valorFormatado: formatCurrency(valorTotal), icone: 'DollarSign' },
  ];
}

/**
 * Indicadores de Contratos (módulo Contratos, TASK-HML-007+ pendência #29).
 *
 * Só contagem por status — o schema atual de `contratos` não tem valor
 * (isso mora em `config_faturamento`, coleção separada); somar exigiria uma
 * consulta extra por contrato (N+1) fora do escopo desta primeira versão.
 * Se um KPI financeiro for necessário aqui no futuro, buscar via
 * `comercialEngine.buscarConfiguracoesComerciais()` (já existe, em lote).
 */
export function indicadoresContratos(contratos = []) {
  const porStatus = (status) => contratos.filter(c => c.status === status).length;
  // "Total de Contratos" = Limpar Filtros (2026-08-23, pedido do usuário,
  // mesmo mecanismo de "Total de Leads" — ver indicadoresLeads acima):
  // `resetar: true` em vez de `filtro`.
  //
  // "Enviado/Assinado" (2026-08-23, achado do usuário — "o card não está
  // filtrando"): 1ª correção introduziu o sentinel `filtro: 'enviado_assinado'`
  // (`(status = "enviado" || status = "assinado")` em `fetchContratos`).
  // CORREÇÃO NO MESMO DIA (pedido do usuário): o card combinado foi
  // substituído por 2 cards individuais — "Enviado" (no lugar de "Rascunho",
  // que saiu da régua de cards) e "Assinado" (o antigo "Enviado/Assinado"
  // agora mostra só `assinado`). Os 6 cards resultantes (Total + Enviado +
  // Assinado + Vigentes + Suspensos + Encerrados) mapeiam 1:1 com as 6
  // colunas do Kanban — nenhum sentinel mais necessário, `filtro` volta a
  // ser sempre um único valor de status (mesmo padrão de Leads/Propostas).
  // "Rascunho" não desapareceu da tela: continua existindo como coluna no
  // Kanban e opção no Select de Status, só não tem mais um card dedicado.
  return [
    { key: 'total', label: 'Total de Contratos', valor: contratos.length, icone: 'FileText', resetar: true },
    { key: 'enviado', label: 'Enviado', valor: porStatus('enviado'), icone: 'Send', filtro: 'enviado' },
    { key: 'assinado', label: 'Assinado', valor: porStatus('assinado'), icone: 'FileSignature', filtro: 'assinado' },
    { key: 'vigentes', label: 'Vigentes', valor: porStatus('vigente'), tom: 'positivo', icone: 'CheckCircle2', filtro: 'vigente' },
    { key: 'suspensos', label: 'Suspensos', valor: porStatus('suspenso'), icone: 'PauseCircle', filtro: 'suspenso' },
    { key: 'encerrados', label: 'Encerrados', valor: porStatus('encerrado'), tom: 'negativo', icone: 'Archive', filtro: 'encerrado' },
  ];
}

// ─── ROADMAP (não implementado — tela ainda não existe) ──────────────────────
// indicadoresEstudosComerciais(estudos)  — aguarda página de listagem de EC.
// Quando essa página for criada, basta uma nova função aqui + o mesmo
// <IndicadoresModulo indicadores={...}/> já usado em Leads/Propostas/Contratos
// — nenhuma refatoração estrutural necessária (arquitetura já preparada para isso).
