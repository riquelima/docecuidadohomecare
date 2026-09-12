// isaAutonomyProfileModel.js — Missao 039 (Governance Consistency + Autonomy
// Profile Model), Fase B.
//
// Formaliza, como MODELO PURO (nunca chamado por policyLayer.js/isaCore.js,
// nunca gate de execucao real), a formula do enunciado:
//   IDENTITY + ROLE + CAPABILITY + ACTION + POLICY + PERMISSION + RISK +
//   CONTEXT + APPROVAL = EFFECTIVE AUTHORIZATION
//
// Por que isto e um modelo separado, e nao uma extensao de policyLayer.js:
// `policyLayer.js` (Missao 007) decide "este AGENTE tem autonomia para esta
// ACAO" — nunca recebe nem considera um perfil/papel de USUARIO HUMANO. Essa
// e exatamente a lacuna que a Missao 037C (`ISA-AUTONOMY-MODEL.md` §2) e a
// Missao 038 (`ISA-APPROVAL-MODEL.md` §3) ja haviam registrado como GAP DE
// PRODUTO, nao de arquitetura: falta o mapeamento "qual papel pode pedir
// qual capability, e com qual teto de risco automatico" — este modulo torna
// esse mapeamento um objeto de dados explicito e testavel, sem inventar
// nenhuma taxonomia de risco nova (reusa `NIVEIS_AUTONOMIA`/`ORDEM_AUTONOMIA`
// de `agent-os-core`, ja usada por `policyLayer.js`/`agentRegistry.js`).
//
// NUNCA usado para autorizar uma execucao real: nenhum chamador em
// `isaCore.js`/`isaOrchestration.js`/nenhuma tool real importa este arquivo.
// E puramente um artefato de especificacao executavel — a mesma disciplina
// ja aplicada a `isaCapabilityCatalog.js` (Missao 038): nunca inventa dado,
// sempre `Object.freeze`, sempre fail-closed em entrada invalida.
import { ORDEM_AUTONOMIA } from 'agent-os-core';

export const DECISOES = Object.freeze({
  ALLOW: 'ALLOW',
  DENY: 'DENY',
  APPROVAL_REQUIRED: 'APPROVAL_REQUIRED',
});

// Papeis RBAC REAIS (apps/web/src/lib/permissions.js::ROLE_DESCRIPTIONS,
// Missao 038 discovery) — replicados aqui como referencia congelada, NUNCA
// importados diretamente de apps/web (agent-runtime nao deve acoplar a
// codigo de UI/rota do app web; mesma disciplina de fronteira ja usada por
// `agentRegistry.js`/`toolRegistry.js` para nao importar schema de dominio).
// Qualquer divergencia futura entre esta lista e `permissions.js` e um GAP
// DE SINCRONIA a ser verificado por uma missao futura, nunca assumido igual
// silenciosamente.
export const PAPEIS_REAIS = Object.freeze([
  'admin', 'financeiro', 'coordenacao', 'enfermagem',
  'comercial', 'rh', 'cuidador', 'visualizacao',
]);

function validarRisco(risco) {
  if (!ORDEM_AUTONOMIA.includes(risco)) {
    throw new Error(`isaAutonomyProfileModel: risco invalido '${risco}' — use um de ${ORDEM_AUTONOMIA.join(', ')}`);
  }
}

function validarPapel(papel) {
  if (!PAPEIS_REAIS.includes(papel)) {
    throw new Error(`isaAutonomyProfileModel: papel invalido '${papel}' — use um de ${PAPEIS_REAIS.join(', ')}`);
  }
}

/**
 * Resolve a AUTORIZAÇÃO EFETIVA de um papel humano sobre uma capability,
 * dado o risco da ação. Modelo puro — não consulta nenhum banco, não
 * decide nada em runtime real.
 *
 * `escopoPapel`: array de capabilities que o papel pode sequer solicitar
 * (fora deste array => DENY incondicional, independente de risco — ex.:
 * `cuidador` nunca solicita nada do domínio Financeiro).
 * `tetoAutonomiaPapel`: nível de `ORDEM_AUTONOMIA` até o qual o papel tem
 * autorização automática para as capabilities do seu escopo (acima disso,
 * `APPROVAL_REQUIRED`, nunca `ALLOW` automático, nunca `DENY` automático —
 * HIGH/CRITICAL sempre vão a um humano decidir, mesma filosofia HITL de
 * `policyLayer.js`).
 *
 * Fail-closed: papel/risco fora do enum conhecido lança, nunca assume um
 * padrão permissivo.
 */
export function resolverAutorizacaoEfetiva({ papel, capability, risco, escopoPapel = [], tetoAutonomiaPapel = 'LOW' }) {
  validarPapel(papel);
  validarRisco(risco);
  validarRisco(tetoAutonomiaPapel);
  if (!capability) {
    throw new Error('isaAutonomyProfileModel.resolverAutorizacaoEfetiva: capability é obrigatória');
  }
  if (!escopoPapel.includes(capability)) {
    return Object.freeze({
      decisao: DECISOES.DENY,
      motivo: `papel '${papel}' não tem a capability '${capability}' em seu escopo`,
    });
  }
  const idxRisco = ORDEM_AUTONOMIA.indexOf(risco);
  const idxTeto = ORDEM_AUTONOMIA.indexOf(tetoAutonomiaPapel);
  if (idxRisco <= idxTeto) {
    return Object.freeze({
      decisao: DECISOES.ALLOW,
      motivo: `risco '${risco}' está dentro do teto de autonomia do papel '${papel}' ('${tetoAutonomiaPapel}')`,
    });
  }
  return Object.freeze({
    decisao: DECISOES.APPROVAL_REQUIRED,
    motivo: `risco '${risco}' excede o teto de autonomia do papel '${papel}' ('${tetoAutonomiaPapel}') — requer aprovação humana`,
  });
}

/**
 * Verifica se um APROVADOR pode aprovar uma solicitação — nunca chamado
 * hoje por `approvalLayer.decidirAprovacao()` (que não valida papel/self-
 * approval ainda, gap registrado em `ISA-APPROVAL-MODEL.md` §3). Modelo de
 * referência para uma extensão futura, aditiva, daquele módulo.
 *
 * Garantias fail-closed: nunca permite auto-aprovação (mesma identidade
 * como solicitante e aprovador); nunca permite aprovador cujo teto de
 * autonomia não cobre o risco da ação.
 */
export function podeAprovar({ aprovadorId, solicitanteId, papelAprovador, risco, tetoAutonomiaAprovador = 'LOW' }) {
  validarPapel(papelAprovador);
  validarRisco(risco);
  validarRisco(tetoAutonomiaAprovador);
  if (!aprovadorId || !solicitanteId) {
    throw new Error('isaAutonomyProfileModel.podeAprovar: aprovadorId e solicitanteId são obrigatórios');
  }
  if (aprovadorId === solicitanteId) {
    return Object.freeze({ pode: false, motivo: 'auto-aprovação nunca é permitida (mesma identidade como solicitante e aprovador)' });
  }
  const idxRisco = ORDEM_AUTONOMIA.indexOf(risco);
  const idxTeto = ORDEM_AUTONOMIA.indexOf(tetoAutonomiaAprovador);
  if (idxRisco > idxTeto) {
    return Object.freeze({ pode: false, motivo: `papel '${papelAprovador}' não tem teto de autonomia suficiente ('${tetoAutonomiaAprovador}') para aprovar risco '${risco}'` });
  }
  return Object.freeze({ pode: true, motivo: `papel '${papelAprovador}' tem teto de autonomia suficiente para aprovar risco '${risco}'` });
}
