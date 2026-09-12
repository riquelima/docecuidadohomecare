/**
 * propostaVersioningEngine.js — TASK-HML-007 (Homologação Definitiva do
 * Versionamento de Propostas). Implementa o padrão oficial "Workflow por
 * Estados + Operações Idempotentes" (DEC-005 / ADR-D033) para a camada de
 * regras puras do versionamento de Propostas.
 *
 * Engine PURO — zero IO, zero PocketBase, zero React. Única fonte de:
 *   - decisão "o que fazer ao editar", dado o status PERSISTIDO no banco
 *     (nunca `initialData`/estado de tela — isso é proibido em qualquer
 *     página, modal, componente ou hook a partir desta tarefa);
 *   - decisão "isso é uma alteração comercial de verdade, ou só um campo
 *     administrativo" (`exigeNovaVersao`) — para não criar V3/V4 por acidente
 *     quando nada que afete o cliente realmente mudou (idempotência);
 *   - validação de consistência do resultado de um workflow de versionamento.
 */

export const DECISAO_EDICAO = Object.freeze({
  ATUALIZAR: 'atualizar',       // proposta ainda não foi comunicada, OU nada comercial mudou — pode gravar direto
  NOVA_VERSAO: 'nova_versao',   // já foi comunicada/negociada E algo comercial mudou — editar cria V+1
  BLOQUEAR: 'bloquear',         // status terminal, ou workflow de versionamento em andamento
});

/**
 * Mapa único "status persistido → o que essa proposta permite, em tese".
 * `enviada`/`em_negociacao` NÃO decidem sozinhos NOVA_VERSAO — apenas que a
 * proposta já foi comunicada; a decisão final depende também de
 * `exigeNovaVersao()` (ver `decidirAcao`).
 */
const MAPA_STATUS = Object.freeze({
  rascunho: 'aberta',                              // nada comunicado — sempre ATUALIZAR
  enviada: 'comunicada',                           // já comunicada — versiona SE houver alteração comercial
  em_negociacao: 'comunicada',
  aprovada: 'terminal',
  rejeitada: 'terminal',
  expirada: 'terminal',
  convertida: 'terminal',
  historica: 'terminal',
  processando_versionamento: 'workflow_em_andamento', // precisa ser resolvido (continuar/cancelar) antes de qualquer edição normal
});

/**
 * Decide o que fazer ao editar uma proposta, dados o status PERSISTIDO e se
 * a edição contém alteração comercial de verdade.
 *
 * @param {{ statusPersistido: string, exigeNovaVersao: boolean }} args
 * @returns {'atualizar'|'nova_versao'|'bloquear'}
 */
export function decidirAcao({ statusPersistido, exigeNovaVersao }) {
  const categoria = MAPA_STATUS[statusPersistido];
  if (categoria === 'aberta') return DECISAO_EDICAO.ATUALIZAR;
  if (categoria === 'comunicada') return exigeNovaVersao ? DECISAO_EDICAO.NOVA_VERSAO : DECISAO_EDICAO.ATUALIZAR;
  // 'terminal', 'workflow_em_andamento', ou status desconhecido — bloqueia por segurança.
  return DECISAO_EDICAO.BLOQUEAR;
}

/**
 * CORREÇÃO 26 (2026-08-20) — CONSOLIDAÇÃO "1 Estudo Comercial = 1 Proposta
 * ativa = N Cenários".
 *
 * "Proposta ATIVA" = a Proposta que hoje OCUPA o slot único de negociação de
 * um Estudo Comercial. Deliberadamente DERIVADA do mesmo `MAPA_STATUS` que já
 * governa `decidirAcao`/`edicaoBloqueada` — esta correção NÃO cria um segundo
 * catálogo de status nem uma segunda noção de "terminal" (a auditoria
 * `AUDITORIA_CONSOLIDACAO_PROPOSTA_CENARIOS_2026-08-20.md`, §4, exigiu
 * explicitamente reusar a regra existente em vez de inventar
 * `status != arquivada`).
 *
 * Ativa  = categoria !== 'terminal'
 *          → rascunho ('aberta'), enviada/em_negociacao ('comunicada'),
 *            processando_versionamento ('workflow_em_andamento').
 * Livre  = categoria === 'terminal'
 *          → aprovada, rejeitada, expirada, convertida, historica.
 *
 * `processando_versionamento` conta como ATIVA de propósito: é uma V2 em voo,
 * e o slot do Estudo Comercial já está comprometido com ela.
 *
 * Status DESCONHECIDO é tratado como ATIVO (fail-closed): na dúvida, o slot é
 * considerado ocupado e a criação de uma segunda Proposta é impedida — mesma
 * postura conservadora de `decidirAcao`, que devolve BLOQUEAR para status que
 * não reconhece.
 *
 * PURO — sem IO. O espelho server-side desta MESMA regra vive em
 * `apps/pocketbase/pb_hooks/bloqueio-proposta-duplicada.pb.js` (o JSVM do
 * PocketBase não importa módulos do app, por isso a lista é reescrita lá — os
 * dois pontos citam um ao outro e a lista abaixo é a fonte de verdade).
 */
export const STATUS_PROPOSTA_TERMINAIS = Object.freeze(
  Object.keys(MAPA_STATUS).filter((s) => MAPA_STATUS[s] === 'terminal')
);

/** @param {string} statusPersistido @returns {boolean} */
export function ehPropostaAtiva(statusPersistido) {
  return MAPA_STATUS[statusPersistido] !== 'terminal';
}

/**
 * E2.1 (2026-07-13) — REGRA ESTRUTURAL: detecta a transição de ACEITE COM
 * VENCEDOR (proposta indo para "aprovada" carregando o cenário escolhido —
 * `simulacao_id` vindo do diálogo E1).
 *
 * Nesse ato, o espelhamento definitivo (CommercialProjectionEngine) é PARTE
 * DO ACEITE: os campos comerciais mudam porque o cliente ESCOLHEU uma das
 * opções JÁ COMUNICADAS — não porque a oferta foi alterada. Portanto o
 * aceite-com-vencedor NUNCA versiona a proposta (R2.10: versão de proposta
 * = re-emissão formal do documento ao cliente, não a decisão dele). O
 * service usa este predicado para aplicar o espelho pelo caminho ATUALIZAR.
 * O BLOQUEIO de terminais permanece intocado (re-aceitar aprovada continua
 * impossível — `decidirAcao` bloqueia antes).
 *
 * PURO — teste permanente em lib/__tests__/propostaVersioningEngine.aceite.test.js.
 */
export function ehAceiteComVencedor(propostaAtual = {}, dadosEditados = {}) {
  return dadosEditados.status === 'aprovada'
    && propostaAtual.status !== 'aprovada'
    && !!dadosEditados.simulacao_id;
}

/**
 * Uso apenas para EXIBIÇÃO (ex.: `disabled` do botão Editar/Pencil nas telas
 * de Propostas) — nunca para decidir o fluxo real de salvamento (que sempre
 * recalcula com dados frescos do banco, em `decidirAcao`).
 *
 * Bloqueia sempre que a categoria do status persistido for 'terminal'
 * (aprovada/rejeitada/expirada/convertida/historica) OU
 * 'workflow_em_andamento' (processando_versionamento) — abrir o formulário
 * de edição normal não faz sentido nesses dois casos (no segundo, a UI deve
 * oferecer a recuperação Continuar/Cancelar, não o formulário).
 */
export function edicaoBloqueada(statusPersistido) {
  const categoria = MAPA_STATUS[statusPersistido];
  return categoria === 'terminal' || categoria === 'workflow_em_andamento';
}

/** Uso apenas para EXIBIÇÃO (ex.: tooltip do botão Editar) — nunca para decidir o fluxo real (que sempre recalcula com dados frescos do banco). */
export function rotuloAcaoEdicao(statusPersistido) {
  if (statusPersistido === 'processando_versionamento') return 'Workflow de versionamento incompleto — abrir para continuar ou cancelar';
  const categoria = MAPA_STATUS[statusPersistido];
  if (categoria === 'terminal') return `Edição bloqueada — status ${statusPersistido}`;
  if (categoria === 'comunicada') return 'Editar (pode criar uma nova versão, se houver alteração comercial)';
  return 'Editar';
}

// Campos que definem "alteração comercial" — qualquer diferença aqui exige
// nova versão. Campos fora desta lista (observações, cliente/paciente,
// dados de contato do responsável financeiro, tags, anexos administrativos)
// NUNCA disparam versionamento, mesmo que mudem.
const CAMPOS_COMERCIAIS = [
  'tipo_atendimento', 'tipo_precificacao', 'valor_plantao', 'periodicidade',
  'quantidade_plantoes', 'quantidade_personalizada', 'valor_mensal',
  'valor_por_periodo', 'valor_por_ciclo', 'valor_equipamentos', 'valor_insumos',
  'valor_implantacao', 'data_inicio_periodo', 'data_fim_periodo',
  'inicio_previsto_atendimento', 'dias_selecionados',
];

// BUG-018 (TASK-HML-007): campos de data comercial — o banco (PocketBase)
// devolve datetime completo ("2026-07-21 00:00:00.000Z"), mas o formulário
// sempre reenvia só a data truncada ("2026-07-21", formato do <input
// type="date">). Sem normalizar, valoresDiferem() comparava as duas strings
// brutas e SEMPRE via diferença — fazendo exigeNovaVersao() retornar `true`
// em toda edição (mesmo trocando só o nome do responsável financeiro),
// quebrando a regra "edição administrativa nunca versiona".
const CAMPOS_DATA_COMERCIAL = new Set(['data_inicio_periodo', 'data_fim_periodo', 'inicio_previsto_atendimento']);
const normalizarData = (v) => (v ? String(v).slice(0, 10) : null);

function valoresDiferem(a, b, ehData = false) {
  if (ehData) return normalizarData(a) !== normalizarData(b);
  if (Array.isArray(a) || Array.isArray(b)) return JSON.stringify(a || []) !== JSON.stringify(b || []);
  const na = Number(a); const nb = Number(b);
  if (!Number.isNaN(na) && !Number.isNaN(nb) && a !== '' && b !== '' && a != null && b != null) return na !== nb;
  return (a ?? null) !== (b ?? null);
}

/** Compara os itens (só os campos que afetam o que é vendido/cobrado). */
function itensDiferem(itensOriginais = [], itensEditados = []) {
  const normalizar = (itens) => (itens || [])
    .map(it => `${it.tipo_item || ''}|${it.descricao || ''}|${Number(it.quantidade) || 0}|${Number(it.valor_unitario) || 0}`)
    .sort();
  const a = normalizar(itensOriginais);
  const b = normalizar(itensEditados);
  return JSON.stringify(a) !== JSON.stringify(b);
}

/**
 * Função pura: esta edição representa uma alteração COMERCIAL de verdade?
 * Compara pricing/itens/tipo de atendimento/precificação/equipamentos/
 * insumos/implantação/valores/datas comerciais entre o estado persistido e o
 * estado editado. Observações internas, tags, anexos e dados administrativos
 * (cliente/paciente/responsável financeiro) NUNCA entram nesta comparação —
 * por isso nunca disparam uma nova versão.
 *
 * @param {object} propostaAtual — registro persistido (fresco do banco)
 * @param {object} dadosEditados — payload que a tela está tentando salvar
 * @param {Array} itensAtuais — itens persistidos da propostaAtual
 * @param {Array} itensEditados — itens que a tela está tentando salvar
 * @returns {boolean}
 */
export function exigeNovaVersao(propostaAtual, dadosEditados, itensAtuais, itensEditados) {
  for (const campo of CAMPOS_COMERCIAIS) {
    if (campo in dadosEditados && valoresDiferem(propostaAtual[campo], dadosEditados[campo], CAMPOS_DATA_COMERCIAL.has(campo))) return true;
  }
  return itensDiferem(itensAtuais, itensEditados);
}

/**
 * Validação de consistência do PRÉ-flip (antes de tocar nos status de V1/V2)
 * — confirma que a cópia de snapshot/pricing/itens para a V2 (ainda em
 * `processando_versionamento`) foi bem-sucedida. Se isto falhar, V1 nunca é
 * tocada — fica seguro abandonar/retomar a V2.
 *
 * `snapshot_comercial` só é exigido na V2 SE a V1 (`original`) também tinha
 * um — não há o que "copiar" quando a origem nunca teve snapshot (ex.:
 * propostas criadas manualmente pelo botão "Nova Proposta", fora do fluxo
 * Lead→Estudo Comercial→Proposta Rascunho, nunca preenchem esse campo).
 * Bug de Homologação encontrado em TASK-HML-007: exigir snapshot
 * incondicionalmente travava o versionamento de qualquer proposta legada/
 * manual, mesmo sem nenhum problema real de cópia.
 *
 * @returns {{ ok: boolean, falhas: string[] }}
 */
export function validarCopiaAntesDoFlip({ original, nova, itensNova }) {
  const falhas = [];
  if (!nova) { falhas.push('V2 não existe'); return { ok: false, falhas }; }
  if (original?.snapshot_comercial && !nova.snapshot_comercial) {
    falhas.push('snapshot_comercial existia na V1 mas não foi copiado para a V2');
  }
  if (nova.valor_mensal == null && nova.quantidade_plantoes == null) falhas.push('pricing não foi copiado/aplicado na V2');
  if (!Array.isArray(itensNova) || itensNova.length === 0) falhas.push('itens não foram copiados para a V2');
  const totalItens = (itensNova || []).reduce((acc, it) => acc + (Number(it.valor_total) || 0), 0);
  if (Math.abs(totalItens - (Number(nova.valor_total) || 0)) > 0.01) {
    falhas.push(`total da V2 não confere com a soma dos itens (valor_total: ${nova.valor_total}, soma itens: ${totalItens})`);
  }
  return { ok: falhas.length === 0, falhas };
}

/**
 * Validação FINAL do workflow (passo 12) — roda depois que V1 já virou
 * "historica" e V2 já virou "rascunho". Cobre exatamente a lista de perguntas
 * definida na homologação.
 *
 * @returns {{ ok: boolean, falhas: string[] }}
 */
export function validarConsistenciaFinal({ original, nova, itensNova, atividadeOk, timelineOk }) {
  const falhas = [];
  if (original.status !== 'historica') falhas.push(`V1 não ficou "historica" (status atual: ${original.status})`);
  if (nova.status !== 'rascunho') falhas.push(`V2 não ficou "rascunho" (status atual: ${nova.status})`);
  if (nova.numero_proposta !== original.numero_proposta) falhas.push(`numero_proposta divergente (V1: ${original.numero_proposta}, V2: ${nova.numero_proposta})`);
  if (Number(nova.versao) !== Number(original.versao) + 1) falhas.push(`versão não incrementou corretamente (V1: ${original.versao}, V2: ${nova.versao})`);
  // snapshot_comercial só é exigido se a V1 também tinha um (ver validarCopiaAntesDoFlip).
  if (original?.snapshot_comercial && !nova.snapshot_comercial) falhas.push('snapshot_comercial existia na V1 mas está ausente na V2');
  if (nova.valor_mensal == null && nova.quantidade_plantoes == null) falhas.push('pricing ausente na V2');
  if (!Array.isArray(itensNova) || itensNova.length === 0) falhas.push('itens ausentes na V2');
  const totalItens = (itensNova || []).reduce((acc, it) => acc + (Number(it.valor_total) || 0), 0);
  if (Math.abs(totalItens - (Number(nova.valor_total) || 0)) > 0.01) falhas.push('total da proposta não confere com a soma dos itens');
  if (!timelineOk) falhas.push('Timeline não foi encontrada para a nova versão');
  if (!atividadeOk) falhas.push('Atividade Comercial não foi encontrada para a nova versão');
  return { ok: falhas.length === 0, falhas };
}
