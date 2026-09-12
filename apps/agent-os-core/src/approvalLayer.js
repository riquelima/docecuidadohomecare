// approvalLayer.js — Missao 007, Etapa 4 (Fundacao Human-in-the-loop).
//
// PD-15 (Missao 005, docs/ai/DECISIONS.md): "Construir o fluxo de
// Human-in-the-loop (aprovacao humana para acoes HIGH/CRITICAL)". Esta
// missao entrega a FUNDACAO (estrutura de dados, ciclo de vida, expiracao,
// auditoria minima) - NAO uma tela real de aprovacao (exige decisao de
// produto: onde/como um coordenador ve e decide a fila - fora do escopo
// tecnico puro desta missao, PD-15 original). Nenhum agente desta missao
// (IOPS/IESC, ambos LOW) chega a criar uma solicitacao real - a fundacao
// existe para que uma FUTURA missao que eleve um agente a HIGH/CRITICAL
// tenha o contrato pronto e testado, em vez de construir isso sob pressao
// junto com a primeira elevacao de autonomia real.
//
// Escopo desta v0 (mesmo racional de D-017/agentRegistry.js, Missao 005):
// registro EM MEMORIA de processo, nao uma collection do PocketBase -
// promover para collection (com UI de aprovacao) e trabalho de uma missao
// futura, quando houver de fato uma acao HIGH/CRITICAL real esperando
// aprovacao (nenhum agente hoje classifica nenhuma acao acima de LOW).
//
// Fluxo (docs/ai/HUMAN-IN-THE-LOOP.md): `policyLayer.js` chama
// `solicitarAprovacao()` automaticamente ao NEGAR uma acao classificada
// HIGH/CRITICAL que excede a autonomia do agente (nunca concede a acao -
// so registra o PEDIDO, para que um humano possa revisar depois) -> humano
// chama `decidirAprovacao()` (APROVADO/REJEITADO) -> OU o approvalId
// EXPIRA sozinho ao passar do prazo. Nenhuma destas funcoes EXECUTA a
// acao solicitada - isso permanece responsabilidade exclusiva do
// chamador, em uma missao futura que de fato use uma aprovacao concedida.
import { randomUUID } from 'node:crypto';

export const ESTADOS_APROVACAO = Object.freeze({
  PENDENTE: 'PENDENTE',
  APROVADO: 'APROVADO',
  REJEITADO: 'REJEITADO',
  EXPIRADO: 'EXPIRADO',
});

const RISCOS_QUE_EXIGEM_APROVACAO = Object.freeze(['HIGH', 'CRITICAL']);
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000; // 24h - prazo de referencia, ajustavel por chamada

const aprovacoes = new Map(); // approvalId -> registro congelado

// Missao 030 (Operational State Foundation, enunciado secao 10) — mirror
// persistente OPT-IN (`approvalStore.js::criarMirrorApproval`), fire-and-
// forget. O Map acima PERMANECE a fonte de verdade sincrona (zero
// regressao) — mesmo padrao ja usado em `isaAudit.js`/`iwaHandoff.js`.
// PURAMENTE INFORMATIVA: nunca autoriza nada por si so (garantia
// preservada — ver cabecalho do arquivo e migration 240).
let mirrorPersistente = null;

/** Injeta o mirror persistente (ex.: `criarMirrorApproval(pb)`). `null` desativa (default). */
export function definirMirrorPersistente(mirror) {
  mirrorPersistente = mirror || null;
}

function espelharSeConfigurado(registro) {
  if (!mirrorPersistente) return;
  Promise.resolve(mirrorPersistente.espelhar(registro)).catch(() => {});
}

function agoraISO() {
  return new Date().toISOString();
}

/**
 * Cria uma solicitacao de aprovacao em estado PENDENTE. NUNCA executa a
 * acao - apenas registra o pedido, com todos os campos exigidos pelo
 * enunciado (approvalId, agentId, acao, motivo, dados relevantes, risco,
 * aprovador [preenchido so na decisao], timestamp, decisao [idem],
 * expiracao). Fail-closed: lanca se `risco` nao for HIGH/CRITICAL - LOW/
 * MEDIUM nao passam pela fila de aprovacao humana obrigatoria desta
 * fundacao (MEDIUM tem seu proprio desenho, ainda nao implementado,
 * `docs/ai/AUTONOMY-MATRIX.md` Fase 2 - nao antecipado aqui).
 */
export function solicitarAprovacao({
  agentId, acao, motivo, dadosRelevantes = {}, risco, correlationId = null, ttlMs = DEFAULT_TTL_MS,
  // Missao 042 (Gate 1, Approval -> Execution): dois campos ADITIVOS,
  // opcionais, nunca exigidos de chamadores anteriores (Missao 007/030) -
  // `alvo` discrimina a INSTANCIA concreta da acao (ex.: id do registro
  // afetado), para que uma aprovacao concedida para um alvo nunca libere a
  // mesma acao contra outro alvo; `solicitanteId` identifica QUEM (humano)
  // disparou a tentativa negada, para que `isaApprovalGovernance.js`
  // (agent-runtime) possa reusar `isaAutonomyProfileModel.js::podeAprovar`
  // e bloquear auto-aprovacao. Sem `solicitanteId`, a aprovacao pode ser
  // DECIDIDA normalmente (decidirAprovacao nao muda), mas nunca podera ser
  // validada contra auto-aprovacao pelo caminho governado - ver
  // isaApprovalGovernance.js para o fail-closed correspondente.
  alvo = null, solicitanteId = null,
}) {
  if (!agentId || !acao || !motivo || !risco) {
    throw new Error('approvalLayer.solicitarAprovacao: agentId, acao, motivo e risco sao obrigatorios');
  }
  if (!RISCOS_QUE_EXIGEM_APROVACAO.includes(risco)) {
    throw new Error(
      `approvalLayer.solicitarAprovacao: risco deve ser HIGH ou CRITICAL (recebido '${risco}') - ` +
      'LOW/MEDIUM nao passam por aprovacao humana obrigatoria nesta fundacao (ver docs/ai/HUMAN-IN-THE-LOOP.md)'
    );
  }
  const approvalId = `apv:${agentId}:${randomUUID()}`;
  const criadoEm = agoraISO();
  const expiraEm = new Date(Date.now() + ttlMs).toISOString();
  const registro = Object.freeze({
    approvalId,
    agentId,
    acao,
    motivo,
    dadosRelevantes,
    risco,
    correlationId,
    alvo,
    solicitanteId,
    status: ESTADOS_APROVACAO.PENDENTE,
    aprovadorId: null,
    decisaoEm: null,
    criadoEm,
    expiraEm,
    // Missao 042 (Gate 1): uma aprovacao APROVADA so libera UMA execucao -
    // `consumirAprovacao()` e o unico jeito de virar `true`, nunca aqui.
    consumida: false,
  });
  aprovacoes.set(approvalId, registro);
  espelharSeConfigurado(registro);
  return registro;
}

function expirarSeNecessario(registro) {
  if (registro.status === ESTADOS_APROVACAO.PENDENTE && new Date(registro.expiraEm).getTime() < Date.now()) {
    const expirado = Object.freeze({ ...registro, status: ESTADOS_APROVACAO.EXPIRADO, decisaoEm: agoraISO() });
    aprovacoes.set(registro.approvalId, expirado);
    espelharSeConfigurado(expirado);
    return expirado;
  }
  return registro;
}

/** Le uma aprovacao, aplicando expiracao automatica se o prazo passou. */
export function obterAprovacao(approvalId) {
  const registro = aprovacoes.get(approvalId);
  if (!registro) return null;
  return expirarSeNecessario(registro);
}

/**
 * Decide uma aprovacao PENDENTE. Fail-closed: lanca se a aprovacao nao
 * existir, ja estiver em estado terminal (APROVADO/REJEITADO/EXPIRADO -
 * uma decisao NUNCA sobrescreve outra, mesmo para "corrigir") ou se
 * `aprovadorId` estiver ausente (nenhuma decisao anonima).
 */
export function decidirAprovacao({ approvalId, aprovadorId, decisao }) {
  if (!['APROVADO', 'REJEITADO'].includes(decisao)) {
    throw new Error(`approvalLayer.decidirAprovacao: decisao invalida '${decisao}' (use 'APROVADO' ou 'REJEITADO')`);
  }
  if (!aprovadorId) {
    throw new Error('approvalLayer.decidirAprovacao: aprovadorId e obrigatorio (nunca uma decisao anonima)');
  }
  const atual = obterAprovacao(approvalId); // ja aplica expiracao, se for o caso
  if (!atual) {
    throw new Error(`approvalLayer.decidirAprovacao: aprovacao '${approvalId}' nao encontrada`);
  }
  if (atual.status !== ESTADOS_APROVACAO.PENDENTE) {
    throw new Error(
      `approvalLayer.decidirAprovacao: aprovacao '${approvalId}' ja esta em estado terminal ` +
      `'${atual.status}' - decisao ignorada (nunca sobrescreve um estado terminal)`
    );
  }
  const decidido = Object.freeze({
    ...atual,
    status: decisao === 'APROVADO' ? ESTADOS_APROVACAO.APROVADO : ESTADOS_APROVACAO.REJEITADO,
    aprovadorId,
    decisaoEm: agoraISO(),
  });
  aprovacoes.set(approvalId, decidido);
  espelharSeConfigurado(decidido);
  return decidido;
}

/**
 * Missao 042 (Gate 1, Approval -> Execution): consome uma aprovacao
 * APROVADA para liberar EXATAMENTE UMA execucao - o unico jeito real de
 * fechar o ciclo "APPROVAL GRANTED -> EXECUTION RELEASED" sem criar um novo
 * approval engine (reusa 100% o registro/ciclo de vida ja existente desde
 * a Missao 007). Fail-closed em toda inconsistencia - nunca lanca uma
 * excecao generica sem motivo explicito, para que o chamador (policyLayer.js)
 * saiba exatamente por que uma redencao falhou:
 *   - approvalId inexistente;
 *   - status != APROVADO (PENDENTE/REJEITADO/EXPIRADO nunca liberam nada -
 *     mesma garantia ja provada por "[nao aumenta autonomia]",
 *     policyLayer.test.js);
 *   - ja consumida antes (protecao contra REPLAY - uma aprovacao concedida
 *     libera UMA execucao, nunca duas);
 *   - `expiraEm` passou MESMO com status APROVADO - uma aprovacao concedida
 *     ha muito tempo e nunca redimida nao deve autorizar uma execucao
 *     arbitrariamente no futuro (extensao deliberada do significado de
 *     `expiraEm`, alem do uso original de "prazo para decidir").
 * Sincrono e sem `await` entre a leitura e a escrita no `Map` - o event
 * loop do Node garante que duas chamadas concorrentes a esta funcao para o
 * MESMO approvalId nunca intercalam, entao a segunda sempre ve
 * `consumida:true` da primeira e lanca (uma unica execucao efetiva sob
 * concorrencia, exigencia explicita do enunciado da Missao 042, Gate 4/
 * Gate 20).
 */
export function consumirAprovacao(approvalId) {
  const atual = obterAprovacao(approvalId); // ja aplica expiracao de PENDENTE, se for o caso
  if (!atual) {
    throw new Error(`approvalLayer.consumirAprovacao: aprovacao '${approvalId}' nao encontrada`);
  }
  if (atual.status !== ESTADOS_APROVACAO.APROVADO) {
    throw new Error(
      `approvalLayer.consumirAprovacao: aprovacao '${approvalId}' nao esta APROVADO ` +
      `(status atual: '${atual.status}') - nao pode ser consumida`
    );
  }
  if (atual.consumida) {
    throw new Error(`approvalLayer.consumirAprovacao: aprovacao '${approvalId}' ja foi consumida - nunca reusada (protecao contra replay)`);
  }
  if (new Date(atual.expiraEm).getTime() < Date.now()) {
    throw new Error(`approvalLayer.consumirAprovacao: aprovacao '${approvalId}' expirou (expiraEm ${atual.expiraEm}) - nao pode mais ser redimida`);
  }
  const consumido = Object.freeze({ ...atual, consumida: true });
  aprovacoes.set(approvalId, consumido);
  espelharSeConfigurado(consumido);
  return consumido;
}

/** Lista aprovacoes PENDENTES (apos aplicar expiracao), opcionalmente filtradas por agente. */
export function listarAprovacoesPendentes(agentId = null) {
  return Array.from(aprovacoes.values())
    .map(expirarSeNecessario)
    .filter((r) => r.status === ESTADOS_APROVACAO.PENDENTE && (!agentId || r.agentId === agentId));
}

/** Uso exclusivo de teste — limpa todas as aprovacoes em memoria. */
export function _resetParaTeste() {
  aprovacoes.clear();
  mirrorPersistente = null;
}
