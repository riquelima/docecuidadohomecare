// isaPatientScaleCoverageResponse.js — Missao 048, Parte H (Rich Business
// Response Language) para o workflow PATIENT_SCALE_COVERAGE_CHAIN.
//
// PROBLEMA (achado por leitura de codigo, Missao 048): `consolidarRespostaDeWorkflow`
// (isaResponse.js, Missao 026/PD-57) classifica cada FOLHA de um workflow
// (step ou filho de fan-out) pela mesma regra de negocio do caminho
// DIRECT_TOOL, mas NUNCA sintetiza uma frase UNICA a partir de MULTIPLAS
// folhas — diferente do caminho DIRECT_TOOL, que ja tem
// `isaResultModel.js::construirMensagemNegocioConfirmacao` por item. Sem
// isto, um workflow de 3 agentes bem-sucedido (IPAD->IESC->IOPS) cai no
// resumo generico de `channelResponse.js::resumoLegivel`
// ("3 acao(oes) confirmada(s)") — nunca a "conclusao operacional unica"
// que a Missao 048 pede.
//
// ESCOPO FECHADO (mesma disciplina de `construirMensagemNegocioConfirmacao`,
// Missao 040 — "nao generalizar por heuristica de dominio/agente"): esta
// funcao reconhece SOMENTE o formato de output ja real e testado do
// workflow `PATIENT_SCALE_COVERAGE_CHAIN` (stepIds fixos declarados em
// `isaWorkflowExamples.js`: 'consultarPaciente'/'identificarLacunas'/
// 'analisarCobertura', e os formatos reais e ja lidos de
// `ipadAgent.js::consultarPaciente` / `iescAgent.js::classificarTurno` /
// `iopsAgent.js::avaliarTurno`). Generalizar para outro workflow exige uma
// nova decisao explicita — nunca uma extrapolacao automatica. Formato
// desconhecido/step ausente => `null` (o chamador mantem o comportamento
// anterior: resumo generico por contagem, nunca um texto inventado).
//
// NUNCA EXPOE (enunciado Missao 048, Parte H): nenhum agentId/
// correlationId/workflowId/stepId/atendimentoId/payload tecnico bruto na
// frase — apenas o nome do paciente (ja um dado de negocio, o mesmo que
// `ipadAgent.js::resumirPaciente` ja devolve para esta identidade
// autorizada) e os FATOS de negocio (coberto/lacuna/pendencia/turno).
import { ESTADOS } from './isaWorkflowModel.js';

const STEP_PACIENTE = 'consultarPaciente';
const STEP_LACUNAS = 'identificarLacunas';
const STEP_COBERTURA = 'analisarCobertura';

// Vocabulario REAL de `iopsAgent.js::avaliarTurno` (leitura direta de
// codigo, Missao 048) — nunca inventado. 'sugerido_shadow' e o UNICO
// resultado que representa uma cobertura de fato encaminhada; os demais
// ('sem_candidato', 'erro_engine') sao lacunas SEM cobertura confirmada.
const RESULTADO_COBERTURA_ENCAMINHADA = 'sugerido_shadow';

function folhaPorStepId(resultadoWorkflow, stepId) {
  return (resultadoWorkflow.steps || []).find((s) => s.stepId === stepId) || null;
}

function listarTurnos(filhos) {
  return filhos.map((f) => f.result?.dados?.turno || f.result?.dados?.analise?.turno).filter(Boolean).join(', ');
}

/**
 * Sintetiza UMA frase de negocio a partir do resultado completo (3 steps,
 * incluindo fan-out) do workflow `PATIENT_SCALE_COVERAGE_CHAIN`. Nunca
 * lanca; `null` quando o formato nao bate (workflow diferente, step
 * ausente, ou passos-base ainda nao concluidos — o chamador decide o
 * fallback).
 */
export function construirMensagemNegocioPatientScaleCoverage(resultadoWorkflow) {
  if (!resultadoWorkflow) return null;
  const stepPaciente = folhaPorStepId(resultadoWorkflow, STEP_PACIENTE);
  const stepLacunas = folhaPorStepId(resultadoWorkflow, STEP_LACUNAS);
  const stepCobertura = folhaPorStepId(resultadoWorkflow, STEP_COBERTURA);
  if (!stepPaciente || !stepLacunas || !stepCobertura) return null;
  // So sintetiza quando os dois primeiros passos de fato completaram com
  // dado de dominio — um workflow PARTIAL/FAILED nestes passos ja tem sua
  // propria mensagem de negocio (NAO_ENCONTRADO/NEGADO/ERRO,
  // `isaResultModel.js::classificarNegocio`, aplicada por
  // `consolidarRespostaDeWorkflow`) — nunca sobrepoe aquela.
  if (stepPaciente.status !== ESTADOS.COMPLETED || stepLacunas.status !== ESTADOS.COMPLETED) return null;
  if (!stepPaciente.result?.dados?.paciente || !Array.isArray(stepLacunas.result?.dados?.achados)) return null;

  const nomePaciente = stepPaciente.result.dados.paciente.nome || 'o paciente';
  const filhos = Array.isArray(stepCobertura.filhos) ? stepCobertura.filhos : [];

  if (filhos.length === 0) {
    return `A escala de ${nomePaciente} está totalmente coberta, sem nenhuma pendência identificada.`;
  }

  const cobertos = filhos.filter((f) => f.status === ESTADOS.COMPLETED && f.result?.dados?.analise?.resultado === RESULTADO_COBERTURA_ENCAMINHADA);
  const semCobertura = filhos.filter((f) => !cobertos.includes(f));

  if (semCobertura.length === 0) {
    return `Identifiquei ${filhos.length} lacuna(s) na escala de ${nomePaciente} (turno(s): ${listarTurnos(filhos)}), e já existe encaminhamento de cobertura para todas.`;
  }
  if (cobertos.length === 0) {
    return `Identifiquei ${filhos.length} lacuna(s) na escala de ${nomePaciente} (turno(s): ${listarTurnos(filhos)}) e ainda não há cobertura confirmada para nenhuma delas.`;
  }
  return `Identifiquei ${filhos.length} lacuna(s) na escala de ${nomePaciente}: ${cobertos.length} já com encaminhamento de cobertura (turno(s): ${listarTurnos(cobertos)}), ${semCobertura.length} ainda pendente(s) (turno(s): ${listarTurnos(semCobertura)}).`;
}
