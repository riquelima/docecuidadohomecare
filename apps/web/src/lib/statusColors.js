// statusColors.js — Fonte única de verdade para cores de status no Salutis Care OS.
// Sprint UX/UI "Padronização Global de Cores" (2026-07-09).
//
// Contém:
// 1. LEAD_PIPELINE_HEX — as 8 cores oficiais do funil comercial (Lead → Ganho/
//    Perdido/Cancelado). Usadas como FALLBACK/seed — a fonte real de verdade
//    para o Kanban de Leads continua sendo o campo `cor` de `leads_catalogos`
//    (configurável pelo usuário, ver hooks/useLeadCatalogos.js). Isto preserva
//    a customização existente: só entra em jogo quando o catálogo não tem cor
//    definida.
// 2. LEAD_PIPELINE_CLASSES — as mesmas 8 cores, como classes Tailwind com
//    variante dark mode automática (para uso em Badge/texto, que precisa
//    contraste correto no tema escuro — hex puro não adapta).
// 3. PROPOSTA_STATUS_COLORS / CONTRATO_STATUS_COLORS / ADITIVO_STATUS_COLORS —
//    paletas PRÓPRIAS de Proposta.status/Contrato.status/Aditivo.status
//    (mesmos valores de pixel de sempre — ver nota do Programa de
//    Implementação ADR-CRM-004 abaixo). Ver docs/engineering/
//    DECISOES_PENDENTES.md para os casos sem correspondência 1:1 exata.
//
// Regra: nenhum outro arquivo deve declarar hex/Tailwind novo para esses
// status — sempre importar daqui.
//
// Sprint B1 (2026-07-21): `contrato_vigente`/`PROPOSTA_STATUS_HEX.convertida`
// importam de designTokens.js (token Success) em vez de declarar `#16A34A`
// próprio — valor de pixel preservado (era, conceitualmente, um estado de
// sucesso — não uma referência à cor institucional). Elimina a 3ª declaração
// paralela do mesmo hex que existia no sistema.
//
// PROGRAMA DE IMPLEMENTAÇÃO ADR-CRM-004 (Fase 2, 2026-08-16): Proposta,
// Contrato e Aditivo passaram a ter paletas PRÓPRIAS (`PROPOSTA_STATUS_HEX`/
// `CLASSES`, `CONTRATO_STATUS_HEX`/`CLASSES`, `ADITIVO_STATUS_HEX`/`CLASSES`)
// em vez de importar `LEAD_PIPELINE_HEX.proposta_rascunho`/
// `.contrato_rascunho`/`.contrato_vigente` — esses 3 códigos deixaram de
// existir em `LEAD_PIPELINE_HEX`/`LEAD_PIPELINE_CLASSES` porque nunca foram
// estados do Lead (eram estados emprestados de Proposta/Contrato — ver
// leadEngine/index.js e ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-
// Operacional.md §7 "statusColors.js: Proposta e Contrato importam as cores
// do pipeline de Lead — MÉDIO"). Nenhum valor de pixel mudou; só a fonte de
// onde cada constante lê o próprio hex/classe.
import { COLORS } from './designTokens';

// ── 1. Funil comercial (Lead) — cores oficiais, usadas como fallback/seed ──
export const LEAD_PIPELINE_HEX = {
  novo_lead:          '#3B82F6',
  contato_inicial:    '#60A5FA',
  estudo_comercial:   '#8B5CF6',
  proposta_enviada:   '#D97706',
  negociacao:         '#EA580C',
  ganho:              '#15803D',
  perdido:            '#DC2626',
  cancelado:          '#6B7280',
};

// ── 2. Mesmas cores, como classes Tailwind (bg/text + dark:) ──────────────
// Usado em Badge/texto, onde precisamos de contraste automático no dark mode
// (hex puro não adapta sozinho).
export const LEAD_PIPELINE_CLASSES = {
  novo_lead:         'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  contato_inicial:   'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
  estudo_comercial:  'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  proposta_enviada:  'bg-amber-200 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200',
  negociacao:        'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  ganho:             'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  perdido:           'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  cancelado:         'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-300',
};

// ── 1b/2b. Paletas próprias de Proposta/Contrato/Aditivo (Fase 2 ADR-CRM-004) ──
// Mesmos valores de pixel que antes eram lidos via LEAD_PIPELINE_HEX/CLASSES
// (proposta_rascunho/contrato_rascunho/contrato_vigente) — apenas
// desacoplados da paleta do Lead, que não é dona desses estados.
const PROPOSTA_RASCUNHO_HEX = '#F59E0B';
const PROPOSTA_RASCUNHO_CLASSE = 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';
const CONTRATO_RASCUNHO_HEX = '#A16207';
const CONTRATO_RASCUNHO_CLASSE = 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300';
const CONTRATO_VIGENTE_HEX = COLORS.success; // Success — valor preservado (#16A34A)
const CONTRATO_VIGENTE_CLASSE = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300';

// ── 3a. Proposta.status — mapeamento semântico aprovado (2026-07-09) ──────
// Vocabulário próprio (rascunho/enviada/em_negociacao/aprovada/rejeitada/
// expirada/convertida/historica/processando_versionamento) é DIFERENTE do
// funil do Lead — reaproveita a família de cor mais próxima:
//   rascunho          → mesma cor de "Proposta Rascunho"
//   enviada           → mesma cor de "Proposta Enviada"
//   em_negociacao     → mesma cor de "Negociação"
//   aprovada          → mesma cor de "Ganho" (proposta aprovada = negócio ganho nessa etapa)
//   rejeitada         → mesma cor de "Perdido"
//   expirada          → mesma cor de "Cancelado" (neutro)
//   convertida        → mesma cor de "Contrato Vigente" (virou contrato)
//   historica/processando_versionamento → mantidos neutros (estados internos/
//     transitórios, sem equivalente nos 11 status oficiais — não fazem parte
//     do pedido, registrado em DECISOES_PENDENTES.md).
export const PROPOSTA_STATUS_COLORS = {
  rascunho:                  PROPOSTA_RASCUNHO_CLASSE,
  enviada:                   LEAD_PIPELINE_CLASSES.proposta_enviada,
  em_negociacao:             LEAD_PIPELINE_CLASSES.negociacao,
  aprovada:                  LEAD_PIPELINE_CLASSES.ganho,
  rejeitada:                 LEAD_PIPELINE_CLASSES.perdido,
  expirada:                  LEAD_PIPELINE_CLASSES.cancelado,
  convertida:                CONTRATO_VIGENTE_CLASSE,
  historica:                 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
  processando_versionamento: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300 animate-pulse',
};

// ── 3b. Contrato.status — mapeamento semântico aprovado (2026-07-09) ──────
// Vocabulário próprio (rascunho/enviado/assinado/vigente/suspenso/encerrado):
//   rascunho  → mesma cor de "Contrato Rascunho"
//   enviado   → mesma cor de "Proposta Enviada" (etapa de envio p/ assinatura)
//   assinado  → mesma cor de "Negociação" (assinado mas ainda não ativado —
//               etapa intermediária antes de virar "Vigente")
//   vigente   → mesma cor de "Contrato Vigente"
//   suspenso  → tom de alerta próprio (não faz parte dos 11 — precisa se
//               distinguir de "encerrado", que é definitivo)
//   encerrado → mesma cor de "Cancelado" (neutro, estado final)
export const CONTRATO_STATUS_COLORS = {
  rascunho:  CONTRATO_RASCUNHO_CLASSE,
  enviado:   LEAD_PIPELINE_CLASSES.proposta_enviada,
  assinado:  LEAD_PIPELINE_CLASSES.negociacao,
  vigente:   CONTRATO_VIGENTE_CLASSE,
  suspenso:  'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  encerrado: LEAD_PIPELINE_CLASSES.cancelado,
};

// ── 4. Equivalente hex (para o marcador colorido do Kanban — components/ui/
// kanban-column.jsx) — mesma correspondência semântica de 3a/3b, mas como
// hex puro (o marcador é um ponto pequeno e sólido, não precisa de variante
// dark separada, igual ao próprio LEAD_PIPELINE_HEX).
export const PROPOSTA_STATUS_HEX = {
  rascunho:                  PROPOSTA_RASCUNHO_HEX,
  enviada:                   LEAD_PIPELINE_HEX.proposta_enviada,
  em_negociacao:             LEAD_PIPELINE_HEX.negociacao,
  aprovada:                  LEAD_PIPELINE_HEX.ganho,
  rejeitada:                 LEAD_PIPELINE_HEX.perdido,
  expirada:                  LEAD_PIPELINE_HEX.cancelado,
  convertida:                CONTRATO_VIGENTE_HEX,
  historica:                 '#71717A',
  processando_versionamento: '#EA580C',
};

export const CONTRATO_STATUS_HEX = {
  rascunho:  CONTRATO_RASCUNHO_HEX,
  enviado:   LEAD_PIPELINE_HEX.proposta_enviada,
  assinado:  LEAD_PIPELINE_HEX.negociacao,
  vigente:   CONTRATO_VIGENTE_HEX,
  suspenso:  '#F59E0B',
  encerrado: LEAD_PIPELINE_HEX.cancelado,
};

// ── 3c. Aditivo.status — TASK-CRM-003 (Fluxo 001, etapa pós-Contrato) ─────
// Mesmo critério de correspondência semântica de 3a/3b — ciclo de vida
// próprio (rascunho/emitido/assinado/vigente/cancelado), simplificado dos 6
// do spec (docs/crm/anexos/ADITIVO_CONTRATUAL.md — "Em
// revisão" fundido em "rascunho", já que não há revisão colaborativa
// implementada nesta etapa).
export const ADITIVO_STATUS_COLORS = {
  rascunho:  CONTRATO_RASCUNHO_CLASSE,
  emitido:   LEAD_PIPELINE_CLASSES.proposta_enviada,
  assinado:  LEAD_PIPELINE_CLASSES.negociacao,
  vigente:   CONTRATO_VIGENTE_CLASSE,
  cancelado: LEAD_PIPELINE_CLASSES.cancelado,
};

export const ADITIVO_STATUS_HEX = {
  rascunho:  CONTRATO_RASCUNHO_HEX,
  emitido:   LEAD_PIPELINE_HEX.proposta_enviada,
  assinado:  LEAD_PIPELINE_HEX.negociacao,
  vigente:   CONTRATO_VIGENTE_HEX,
  cancelado: LEAD_PIPELINE_HEX.cancelado,
};

// ── 4. Central de Alertas — cor por TIPO de alerta ────────────────────────
// Decisão do PO em 16/08/2026: "coloque cores que conversam com os cards,
// ou seja, recebimento verde, pagamento vermelho e assim por diante".
//
// O QUE ISSO REVERTE, E POR QUÊ ESTÁ AQUI E NÃO NOS TOKENS DO DS
// ---------------------------------------------------------------
// A DS-020G (01/08/2026) colapsou as 7 cores próprias destes cards nos 4
// tons semânticos do Design System (positive/attention/critical/info),
// deliberadamente tirando da cor o papel de identificar o TIPO e deixando-a
// só com o papel de indicar SEVERIDADE. O PO reavaliou e escolheu o caminho
// oposto para esta tela: aqui a cor volta a ser TAXONOMIA — o assunto do
// card ("dinheiro que entra", "dinheiro que sai", "documento", "escala").
//
// Taxonomia de domínio é exatamente o que este arquivo já governa
// (LEAD_PIPELINE_HEX, PROPOSTA_STATUS_HEX, CONTRATO_STATUS_HEX). Por isso a
// paleta mora aqui e NÃO vira token do Design System: os 4 tons semânticos
// continuam significando severidade em Badge/Alert/Toast no sistema
// inteiro, sem serem contaminados pela leitura de tipo desta tela. A
// largura do filete (3px) continua sendo token do DS — o que é sistema
// segue no sistema; o que é vocabulário de negócio, aqui.
//
// COMO A PALETA FOI ESCOLHIDA
// ---------------------------
// Sete matizes bem separadas no círculo cromático, mas todas na MESMA faixa
// de profundidade e saturação moderada — é isso que evita o efeito
// "arco-íris" e dá a leitura institucional. `acento` é o filete de 3px e o
// traço do ícone; `tinta` é o fundo do círculo do ícone, e só aparece
// quando há ocorrência (zerado, o círculo usa o neutro do DS).
//
// Contraste verificado (WCAG 2.1) — `acento` sobre `tinta`, que é o par de
// leitura do ícone: menor razão 4,77:1 (Margens), maior 6,80:1
// (Adiantamentos). Todas acima de 4,5:1, folgadamente acima do 3:1 exigido
// para objeto gráfico. `acento` sobre o branco do card: mínimo 5,48:1.
export const ALERTA_TIPO_CORES = {
  // Financeiro — dinheiro que SAI da empresa.
  pagamento_cuidadora:         { acento: '#9F2B2B', tinta: '#F7E4E2' }, // vermelho
  // Financeiro — dinheiro que ENTRA.
  recebimento_cliente:         { acento: '#1B6B52', tinta: '#DFF0E8' }, // verde
  // Financeiro — fato registrado, sem risco implícito.
  adiantamento:                { acento: '#1F4E8C', tinta: '#E1E9F5' }, // azul
  // Financeiro — risco de rentabilidade.
  margem_baixa:                { acento: '#8C6114', tinta: '#FAEEDA' }, // âmbar
  // Documental — dourado da identidade dos documentos institucionais.
  documento_cuidadora:         { acento: '#755A2E', tinta: '#F3EBDC' }, // dourado
  // Assistencial/escala — família própria, para não competir com o financeiro.
  escala_sem_cobertura:        { acento: '#9A4526', tinta: '#FAE7DE' }, // terracota
  escala_conflito_cuidadora:   { acento: '#7B3A5E', tinta: '#F3E3EC' }, // ameixa
};
