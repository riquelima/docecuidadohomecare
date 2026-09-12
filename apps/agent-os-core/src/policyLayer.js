// policyLayer.js — Missao 005 (Agent OS Foundation), estendido na Missao 007.
//
// Ponto UNICO de decisao "esta execucao pode acontecer agora?" — antes desta
// missao, essa garantia vivia so na estrutura do codigo do IOPS (o worker
// simplesmente nunca chamava nada fora do escopo) + testes (GATE 4, Missao
// 004) + API Rules do banco. Este modulo formaliza a mesma garantia como um
// componente explicito e reutilizavel (fecha G-11, `docs/ai/
// GAPS-DEPENDENCIES-RISKS.md` §6), sem substituir nenhuma das camadas
// anteriores — e uma camada A MAIS, nao uma unica linha de defesa.
//
// Regra central (`docs/ai/AUTONOMY-MATRIX.md`/`AUTONOMY-GOVERNANCE.md`):
// uma acao so e autorizada automaticamente se o nivel de risco da acao
// (classificado pelo chamador, nunca pelo agente) for <= a autonomiaAtual
// do agente no Agent Registry. Nunca o inverso, nunca por excecao "so desta
// vez". Acima disso, a resposta e sempre negacao.
//
// MISSAO 007 (Etapa 4 - fundacao Human-in-the-loop, PD-15): quando a acao
// negada e classificada HIGH ou CRITICAL, a negacao AGORA tambem registra
// uma solicitacao de aprovacao (`approvalLayer.solicitarAprovacao`) - nunca
// concede a execucao (o PolicyDenyError continua sendo lancado, sempre),
// so garante que existe um artefato auditavel/consultavel para um humano
// revisar depois. Denials de MEDIUM (excedendo LOW) continuam EXATAMENTE
// como antes - sem criar aprovacao - porque o desenho de MEDIUM (aprovacao
// item-a-item de Fase 2, `docs/ai/AUTONOMY-MATRIX.md` §3) e um fluxo
// diferente, ainda nao construido, e nao antecipado por esta missao (regra
// explicita do enunciado: "nao implementar HIGH/CRITICAL" refere-se a
// CONCEDER execucao nesses niveis - registrar o PEDIDO negado nao concede
// nada, e o oposto: formaliza a rejeicao com trilha auditavel).
import { randomUUID } from 'node:crypto';
import { obterAgente, ORDEM_AUTONOMIA } from './agentRegistry.js';
import { solicitarAprovacao, obterAprovacao, consumirAprovacao } from './approvalLayer.js';

export class PolicyDenyError extends Error {
  constructor(motivo, detalhe = {}) {
    super(motivo);
    this.name = 'PolicyDenyError';
    this.detalhe = detalhe;
  }
}

const NIVEIS_QUE_GERAM_APROVACAO = Object.freeze(['HIGH', 'CRITICAL']);

function negar(motivo, detalhe) {
  throw new PolicyDenyError(motivo, detalhe);
}

/**
 * Autoriza (ou lanca PolicyDenyError) a execucao automatica de UMA acao de
 * UM agente. Retorna um objeto de autorizacao imutavel contendo o
 * `correlationId`/`actorId` gerados na borda — mesma decisao ja registrada
 * em `docs/ai/AGENT-OS-ARCHITECTURE.md` §7 ("Policy Layer... gera o
 * correlationId/actorId do envelope de auditoria").
 *
 * Missao 031 (Observability + Distributed Trace Foundation, RT-003,
 * enunciado secao 3 — PROPAGACAO): `correlationId` e agora um parametro
 * OPCIONAL e ADITIVO. Quando o CHAMADOR ja possui um correlationId de uma
 * etapa anterior (ex.: `isaFoundation.js::autorizarExecucaoIsa` recebendo
 * o correlationId do proprio ingress do canal — ver `isaCore.js`, ETAPA
 * 0), ele pode ser passado aqui para SER REUSADO em vez de substituido
 * silenciosamente por um novo (exatamente o que o enunciado proibe).
 * Quando ausente (TODOS os chamadores anteriores a esta missao, e a
 * imensa maioria dos chamadores SEMPRE — cada sub-invocacao de agente de
 * dominio via `agentFoundationFactory.js`/`salutisAgentAdapter.js`
 * continua, DE PROPOSITO, gerando o SEU PROPRIO correlationId por
 * chamada, design deliberado desde as Missoes 011/020/021 — nunca alterado
 * por esta missao), o comportamento e IDENTICO ao de antes: um novo
 * `corr:<agentId>:<uuid>` e gerado aqui.
 */
// Missao 048, Parte B (Approval -> Execution Integrity, achado real): antes
// desta missao, NENHUM chamador real deste modulo passava `solicitanteId`
// para `solicitarAprovacao` — toda solicitacao automatica (linha abaixo)
// nascia sem saber quem (humano) disparou a tentativa negada. Isso tornava
// `isaApprovalGovernance.js::decidirAprovacaoGovernada` (Missao 042, ja
// IMPLEMENTED+TESTED como modulo isolado) inutilizavel na pratica: seu
// fail-closed obrigatorio ("aprovacao sem solicitanteId nunca pode ser
// decidida por este caminho governado") sempre disparava, deixando SOMENTE
// o caminho nao-governado `approvalLayer.decidirAprovacao` (sem nenhuma
// checagem de auto-aprovacao/teto de aprovador) como via real de decisao —
// exatamente o gap que a Missao 042 foi criada para fechar, reaberto por
// falta de propagacao. Corrigido de forma aditiva: `solicitanteId` e um
// parametro OPCIONAL novo (default `null` — chamadores anteriores a esta
// missao continuam com comportamento IDENTICO, nenhuma regressao), que So
// se torna util quando o chamador (`isaOrchestration.js::invocarAgentes`,
// unico ponto de decisao real da ISA) o preenche com `identidade.id` do
// usuario final autenticado. Nunca inventa uma origem de identidade nova —
// reusa a MESMA `identidade` ja resolvida/autorizada rio abaixo por cada
// agente de dominio.
export function autorizarExecucaoAutomatica({
  agentId, acao, nivelAcao, correlationId, approvalId = null, solicitanteId = null,
}) {
  if (!agentId || !acao || !nivelAcao) {
    negar('parametros obrigatorios ausentes (agentId, acao, nivelAcao)', { agentId, acao, nivelAcao });
  }
  const agente = obterAgente(agentId);
  if (!agente) {
    negar(`agente '${agentId}' nao registrado — negado por padrao (fail-closed)`, { agentId });
  }
  if (!agente.ativo) {
    negar(`agente '${agentId}' esta inativo (kill switch) — execucao negada`, { agentId });
  }
  const idxAcao = ORDEM_AUTONOMIA.indexOf(nivelAcao);
  const idxAtual = ORDEM_AUTONOMIA.indexOf(agente.autonomiaAtual);
  if (idxAcao < 0) {
    negar(`nivel de acao desconhecido: '${nivelAcao}'`, { agentId, acao, nivelAcao });
  }
  if (idxAcao > idxAtual) {
    // Missao 042 (Gate 1, Approval -> Execution): se o CHAMADOR fornece o
    // id de uma aprovacao previamente CONCEDIDA para esta MESMA acao/
    // agente, tenta redimi-la para liberar a execucao agora — o unico
    // caminho real que fecha o ciclo "APPROVAL GRANTED -> EXECUTION
    // RELEASED" (D-335, Missao 041). Fail-closed em qualquer
    // inconsistencia (nao encontrada, agente/acao nao correspondem,
    // status != APROVADO, ja consumida, expirada): cai silenciosamente
    // para o fluxo de negacao/nova-solicitacao de sempre — NUNCA lanca por
    // conta propria, e NUNCA concede so por o approvalId ter sido
    // informado (ele precisa apontar para uma aprovacao real, decidida,
    // para ESTA acao/agente, ainda nao usada).
    if (approvalId) {
      const aprovacaoExistente = obterAprovacao(approvalId);
      const correspondeAEstaAcao = aprovacaoExistente
        && aprovacaoExistente.status === 'APROVADO'
        && aprovacaoExistente.agentId === agentId
        && aprovacaoExistente.acao === acao
        && !aprovacaoExistente.consumida;
      if (correspondeAEstaAcao) {
        try {
          consumirAprovacao(approvalId);
          return Object.freeze({
            autorizado: true,
            agentId,
            acao,
            nivel: nivelAcao,
            actorId: agente.actorId || `agente:${agentId.toLowerCase()}`,
            correlationId: correlationId || `corr:${agentId}:${randomUUID()}`,
            timestamp: new Date().toISOString(),
            // Rastreabilidade (Gate 2): esta execucao especifica so foi
            // liberada porque uma aprovacao humana concreta autorizou —
            // nunca uma elevacao automatica de autonomia do agente.
            aprovacaoConsumida: approvalId,
          });
        } catch {
          // Corrida rara (expirou/foi consumida entre a leitura acima e
          // `consumirAprovacao`) — cai para o fluxo de negacao normal
          // abaixo, nunca lanca aqui nem mascara com um "allow" indevido.
        }
      }
    }
    let novaSolicitacaoId = null;
    if (NIVEIS_QUE_GERAM_APROVACAO.includes(nivelAcao)) {
      // Etapa 4 (Missao 007): registra o PEDIDO negado como uma solicitacao
      // de aprovacao consultavel — nunca concede a execucao. Erro ao
      // registrar a solicitacao NUNCA deve mascarar a negacao original
      // (o PolicyDenyError abaixo e lancado de qualquer forma).
      try {
        const aprovacao = solicitarAprovacao({
          agentId,
          acao,
          motivo: `acao '${acao}' classificada ${nivelAcao} excede a autonomia atual de '${agentId}' (${agente.autonomiaAtual})`,
          dadosRelevantes: { nivelAcao, autonomiaAtual: agente.autonomiaAtual },
          risco: nivelAcao,
          // Missao 048, Parte B — ver JSDoc acima: aditivo, `null` quando o
          // chamador nao informar (comportamento identico a antes desta
          // missao).
          solicitanteId,
        });
        novaSolicitacaoId = aprovacao.approvalId;
      } catch (e) {
        console.error('[policyLayer] falha ao registrar solicitacao de aprovacao (negacao mantida):', e.message);
      }
    }
    negar(
      `acao '${acao}' classificada ${nivelAcao} excede a autonomia atual de '${agentId}' (${agente.autonomiaAtual}) ` +
      `— requer aprovacao humana` + (novaSolicitacaoId ? ` (solicitacao registrada: ${novaSolicitacaoId})` : ' (nao registrada nesta fundacao para este nivel, ver docs/ai/HUMAN-IN-THE-LOOP.md)'),
      { agentId, acao, nivelAcao, autonomiaAtual: agente.autonomiaAtual, approvalId: novaSolicitacaoId }
    );
  }
  return Object.freeze({
    autorizado: true,
    agentId,
    acao,
    nivel: nivelAcao,
    actorId: agente.actorId || `agente:${agentId.toLowerCase()}`,
    // Missao 031 (RT-003) — ver JSDoc acima: reusa `correlationId` quando
    // o chamador ja tem um (nunca gera um segundo para a MESMA etapa).
    correlationId: correlationId || `corr:${agentId}:${randomUUID()}`,
    timestamp: new Date().toISOString(),
  });
}

/** true/false sem lancar — uso em checagens que nao devem interromper fluxo. */
export function autorizado({ agentId, acao, nivelAcao }) {
  try {
    autorizarExecucaoAutomatica({ agentId, acao, nivelAcao });
    return true;
  } catch {
    return false;
  }
}
