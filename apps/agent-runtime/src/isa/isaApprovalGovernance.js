// isaApprovalGovernance.js — Missao 042 (Gate 1: Approval -> Execution).
//
// Fecha o gap registrado em `docs/ai/DECISIONS.md` §104 (D-333/D-335,
// Missao 041): `approvalLayer.decidirAprovacao()` (agent-os-core, Missao
// 007) decide uma aprovacao sem NENHUMA verificacao de quem pode aprovar —
// nem auto-aprovacao, nem teto de autonomia do papel do aprovador.
// `isaAutonomyProfileModel.js::podeAprovar` (Missao 039) ja formaliza
// exatamente essa regra, testada, mas nunca foi chamada por nenhum caminho
// real (mesmo arquivo, comentario de cabecalho).
//
// Este modulo e a COLA entre os dois, na camada certa: `approvalLayer.js`
// (agent-os-core) NUNCA deve importar `isaAutonomyProfileModel.js`
// (agent-runtime) - inverteria a direcao de dependencia do monorepo
// (agent-runtime -> agent-os-core, nunca o contrario). Este arquivo vive em
// agent-runtime exatamente por isso: pode importar dos dois lados.
//
// NAO cria um novo approval engine (exigencia explicita do enunciado da
// Missao 042, Gate 1) - toda leitura/decisao/persistencia continua 100% em
// `approvalLayer.js`; este modulo so decide SE chama `decidirAprovacao`,
// nunca reimplementa o ciclo de vida da aprovacao.
import { obterAprovacao, decidirAprovacao, ESTADOS_APROVACAO } from 'agent-os-core';
import { podeAprovar } from './isaAutonomyProfileModel.js';

export class ApprovalGateError extends Error {
  constructor(motivo, detalhe = {}) {
    super(motivo);
    this.name = 'ApprovalGateError';
    this.detalhe = detalhe;
  }
}

/**
 * Decide uma aprovacao PENDENTE de forma GOVERNADA: para uma decisao
 * REJEITADO, so repassa para `decidirAprovacao` (rejeitar nunca eleva
 * privilegio, nenhuma checagem adicional e necessaria). Para uma decisao
 * APROVADO, exige `papelAprovador`/`tetoAutonomiaAprovador` e valida via
 * `podeAprovar` (auto-aprovacao + teto de autonomia insuficiente) ANTES de
 * chamar `decidirAprovacao` — se a checagem falhar, a aprovacao permanece
 * PENDENTE (nunca decidida, nunca "gasta" por uma tentativa negada).
 *
 * Fail-closed OBRIGATORIO: uma aprovacao criada sem `solicitanteId`
 * (`approvalLayer.solicitarAprovacao`, campo aditivo da Missao 042) NUNCA
 * pode ser aprovada por este caminho - nao ha como provar ausencia de
 * auto-aprovacao sem saber quem solicitou. Isto e deliberado: qualquer
 * caminho de producao que queira usar aprovacao governada precisa passar
 * `solicitanteId` em `solicitarAprovacao` (nenhum caminho real faz isso
 * hoje - mesmo estado "modelo pronto, nao consumido" ja documentado para
 * `isaAutonomyProfileModel.js`, D-333).
 */
export function decidirAprovacaoGovernada({ approvalId, aprovadorId, decisao, papelAprovador, tetoAutonomiaAprovador = 'LOW' }) {
  if (!approvalId) {
    throw new ApprovalGateError('isaApprovalGovernance.decidirAprovacaoGovernada: approvalId e obrigatorio');
  }
  if (!['APROVADO', 'REJEITADO'].includes(decisao)) {
    throw new ApprovalGateError(`isaApprovalGovernance.decidirAprovacaoGovernada: decisao invalida '${decisao}'`);
  }
  const registro = obterAprovacao(approvalId);
  if (!registro) {
    throw new ApprovalGateError(`isaApprovalGovernance.decidirAprovacaoGovernada: aprovacao '${approvalId}' nao encontrada`, { approvalId });
  }
  if (registro.status !== ESTADOS_APROVACAO.PENDENTE) {
    // Deixa `decidirAprovacao` produzir a mensagem fail-closed padrao
    // (estado terminal) — nunca duplica essa regra aqui.
    return decidirAprovacao({ approvalId, aprovadorId, decisao });
  }
  if (decisao === 'REJEITADO') {
    // Rejeitar nunca concede nada — nenhuma checagem de papel/auto-
    // aprovacao e necessaria (qualquer aprovador valido pode rejeitar).
    return decidirAprovacao({ approvalId, aprovadorId, decisao });
  }
  // decisao === 'APROVADO' a partir daqui — o unico caminho que pode
  // elevar privilegio, portanto o unico que exige a checagem completa.
  if (!registro.solicitanteId) {
    throw new ApprovalGateError(
      `isaApprovalGovernance.decidirAprovacaoGovernada: aprovacao '${approvalId}' foi criada sem solicitanteId — ` +
      'impossivel provar ausencia de auto-aprovacao por este caminho governado (aprovacao permanece PENDENTE)',
      { approvalId }
    );
  }
  if (!papelAprovador) {
    throw new ApprovalGateError('isaApprovalGovernance.decidirAprovacaoGovernada: papelAprovador e obrigatorio para decidir APROVADO', { approvalId });
  }
  const resultado = podeAprovar({
    aprovadorId,
    solicitanteId: registro.solicitanteId,
    papelAprovador,
    risco: registro.risco,
    tetoAutonomiaAprovador,
  });
  if (!resultado.pode) {
    // BLOQUEADO — a aprovacao permanece PENDENTE (nunca decidida por uma
    // tentativa nao autorizada; um aprovador de verdade ainda pode decidi-
    // la depois).
    throw new ApprovalGateError(
      `isaApprovalGovernance.decidirAprovacaoGovernada: aprovador nao autorizado (${resultado.motivo})`,
      { approvalId, aprovadorId, motivo: resultado.motivo }
    );
  }
  return decidirAprovacao({ approvalId, aprovadorId, decisao: 'APROVADO' });
}
