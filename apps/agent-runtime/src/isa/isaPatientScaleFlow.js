// isaPatientScaleFlow.js — Missao 018 (IPAD Foundation + primeiro fluxo
// multiagente real de negocio), secoes 9/10/11.
//
// Fluxo demonstrativo, READ-ONLY (enunciado, secao 9): "Consultar situacao
// de paciente e verificar escala/cobertura relacionada."
//
//   ISA -> IPAD (identifica paciente/contexto)
//       -> IESC (identifica lacunas de escala do paciente/data — tool
//          `identificarLacunasEscala`, Missao 018, `iescAgent.js`)
//       -> IOPS (para cada lacuna, analisa cobertura via coverageEngine —
//          tool `analisarCoberturaAtendimento`, Missao 018, `iopsAgent.js`)
//       -> resultado consolidado -> ISA -> resposta.
//
// DELIBERADAMENTE SEPARADO de `isaOrchestration.js::invocarAgentes`
// (Missao 011/016/017, INALTERADO nesta missao — "nao alterar a
// arquitetura congelada", enunciado): `invocarAgentes` resolve destinos
// INDEPENDENTES de um roteamento multi-dominio (uma mensagem, N dominios
// nao relacionados); este arquivo resolve uma CADEIA DEPENDENTE (o
// resultado de um agente e insumo do proximo) — um problema
// estruturalmente diferente, que mereceu sua propria funcao em vez de
// forcar `invocarAgentes` a suportar dependencia entre destinos (o que
// mudaria seu contrato para todo chamador existente).
//
// Cada etapa usa EXCLUSIVAMENTE `agent-os-core::executarAcaoDeAgente`
// (Policy Layer + Tool Registry + Network Identity + timeout/retry/
// idempotencia, Missoes 005/007/017) — zero bypass (enunciado, secao 6).
// A falha de um agente NUNCA e mascarada (enunciado, secao 11): o
// resultado de cada etapa e sempre preservado no envelope de retorno,
// mesmo quando uma etapa posterior nao pode ser executada por causa dela.
//
// NUNCA escreve nada, nunca aloca cuidadora, nunca altera escala, nunca
// envia comunicacao, nunca altera financeiro (enunciado, secao 9) — as
// tres tools chamadas (`consultarPaciente`, `identificarLacunasEscala`,
// `analisarCoberturaAtendimento`) sao, cada uma, comprovadamente
// somente-leitura (ver `docs/ai/MULTIAGENT-PATIENT-SCALE-FLOW.md`).
import { randomUUID } from 'node:crypto';
import { executarAcaoDeAgente } from 'agent-os-core';
import { IPAD_AGENT_ID } from '../ipadFoundation.js';
import { IESC_AGENT_ID } from '../iescFoundation.js';
import { IOPS_AGENT_ID } from '../iopsFoundation.js';
import { NOME_TOOL_IESC_LACUNAS, NOME_TOOL_IOPS_COBERTURA } from '../patientFlowTools.js';

export const ESTADOS_FLUXO_PACIENTE_ESCALA = Object.freeze({
  OK: 'OK',
  PARCIAL: 'PARCIAL',
  CRITERIO_AUSENTE: 'CRITERIO_AUSENTE',
  FALHA_IPAD: 'FALHA_IPAD',
  FALHA_IESC: 'FALHA_IESC',
});

/**
 * Executa o fluxo demonstrativo completo. Nunca lanca — cada etapa
 * resulta em um estado explicito (mesma filosofia de toda a fundacao
 * ISA: nao-execucao/falha e um ESTADO, nunca uma excecao nao tratada).
 *
 * @param {object} params
 * @param {object} [params.identidade] - identidade ja resolvida pela ISA
 *   (isaIdentity.js) — repassada EXPLICITAMENTE ao IPAD (cuja tool declara
 *   `recebeIdentidade: true`), desde a Missao POS-053-I (Hardening de
 *   Seguranca de Identidade, FRENTE 1) tambem ao IESC (cuja tool
 *   `identificarLacunasEscala` passou a exigir autorizacao de entidade —
 *   ver `iescAuthorization.js`/`patientFlowTools.js`), e desde a Missao
 *   ISA-FECHAMENTO-POS-HARDENING (FRENTE 1 — IOPS Authorization) tambem
 *   ao IOPS (cuja tool `analisarCoberturaAtendimento` passou a exigir
 *   autorizacao de entidade sobre o paciente dono do atendimento — ver
 *   `iopsAuthorization.js`/`patientFlowTools.js`). Os TRES agentes desta
 *   cadeia agora recebem e aplicam identidade — nenhum gap remanescente
 *   de propagacao de identidade nesta cadeia especifica.
 * @param {string} params.pacienteId
 * @param {string} params.dataStr - 'YYYY-MM-DD'
 * @param {object} [opts]
 * @param {number} [opts.timeoutMs] - repassado a cada `executarAcaoDeAgente`.
 *
 * @returns {Promise<object>} envelope com `missionCorrelationId` (Missao
 *   018, secao 10 — 1 id unico para toda a missao/fluxo), `timeline`
 *   (ordem de execucao + `correlationId` PROPRIO de cada agente — os
 *   "child execution ids" pedidos pelo enunciado), e o resultado
 *   distinguivel por agente em `porAgente.{IPAD,IESC,IOPS}`.
 */
export async function consultarSituacaoPacienteEEscala({ identidade, pacienteId, dataStr } = {}, opts = {}) {
  const missionCorrelationId = `missao:${randomUUID()}`;
  const timeline = [];

  if (!pacienteId || !dataStr) {
    return Object.freeze({
      missionCorrelationId,
      estado: ESTADOS_FLUXO_PACIENTE_ESCALA.CRITERIO_AUSENTE,
      motivo: 'pacienteId e dataStr sao obrigatorios',
      timeline: Object.freeze(timeline),
    });
  }

  // 1) ISA -> IPAD: identifica o paciente/contexto.
  const resultadoIpad = await executarAcaoDeAgente({
    agentId: IPAD_AGENT_ID,
    tool: 'consultarPaciente',
    acao: 'consultar_paciente',
    nivelAcao: 'LOW',
    args: [{ identidade, pacienteId }],
    ...(opts.timeoutMs ? { timeoutMs: opts.timeoutMs } : {}),
  });
  timeline.push(Object.freeze({
    ordem: 1, agentId: IPAD_AGENT_ID, tool: 'consultarPaciente', ok: resultadoIpad.ok, correlationId: resultadoIpad.correlationId,
  }));

  // IPAD pode "falhar" de duas formas distintas, ambas tratadas aqui como
  // a MESMA razao para parar a cadeia (enunciado secao 7: "se IPAD nao
  // puder executar por falta de dados/autorizacao: retornar estado
  // explicito"): (a) falha de TRANSPORTE — Policy Layer negou
  // (`PolicyDenyError`, ex.: IPAD inativo/kill switch) ou o Tool Registry/
  // timeout falhou — sinalizada por `resultadoIpad.ok === false`; (b)
  // falha de DOMINIO — a tool executou sem lancar, mas
  // `ipadAgent.js::consultarPaciente` retornou `{ok:false, estado:
  // ACESSO_NEGADO|NAO_ENCONTRADO|CRITERIO_AUSENTE, ...}` (autorizacao de
  // entidade negada ou paciente inexistente) — sinalizada por
  // `resultadoIpad.dados.ok === false`. Checar SOMENTE `resultadoIpad.ok`
  // esconderia o caso (b) e deixaria a cadeia continuar para IESC/IOPS sem
  // um paciente valido/autorizado — exatamente o que o enunciado proibe
  // ("nao inventar resultado").
  const ipadIdentificouPaciente = Boolean(resultadoIpad.ok && resultadoIpad.dados && resultadoIpad.dados.ok === true);
  if (!ipadIdentificouPaciente) {
    // enunciado secao 7/11: "retornar estado explicito", "a ISA nao deve
    // mascarar falhas" — a cadeia para aqui, mas o resultado do IPAD (o
    // erro real, correlationId incluido) e preservado integralmente.
    return Object.freeze({
      missionCorrelationId,
      estado: ESTADOS_FLUXO_PACIENTE_ESCALA.FALHA_IPAD,
      pacienteId,
      porAgente: Object.freeze({ IPAD: resultadoIpad }),
      timeline: Object.freeze(timeline),
    });
  }

  // 2) ISA -> IESC: identifica lacunas de escala do paciente/data.
  const resultadoIesc = await executarAcaoDeAgente({
    agentId: IESC_AGENT_ID,
    tool: NOME_TOOL_IESC_LACUNAS,
    acao: 'identificar_lacunas_escala',
    nivelAcao: 'LOW',
    // Missao POS-053-I, FRENTE 1: `identidade` passa a ser repassada
    // explicitamente (mesmo padrao ja usado para IPAD, 2 linhas acima) —
    // a tool do IESC agora aplica `iescAuthorization.js` antes de ler
    // qualquer dado; sem `identidade` aqui, toda chamada desta cadeia
    // passaria a falhar com IDENTIDADE_OBRIGATORIA.
    args: [{ identidade, pacienteId, dataStr }],
    ...(opts.timeoutMs ? { timeoutMs: opts.timeoutMs } : {}),
  });
  timeline.push(Object.freeze({
    ordem: 2, agentId: IESC_AGENT_ID, tool: NOME_TOOL_IESC_LACUNAS, ok: resultadoIesc.ok, correlationId: resultadoIesc.correlationId,
  }));

  if (!resultadoIesc.ok) {
    return Object.freeze({
      missionCorrelationId,
      estado: ESTADOS_FLUXO_PACIENTE_ESCALA.FALHA_IESC,
      pacienteId,
      porAgente: Object.freeze({ IPAD: resultadoIpad, IESC: resultadoIesc }),
      timeline: Object.freeze(timeline),
    });
  }

  // 3) ISA -> IOPS: para cada lacuna_parcial identificada pelo IESC, pede
  // uma analise de cobertura (leitura, nunca aloca). A falha de UM
  // atendimento NUNCA interrompe os demais (enunciado secao 11 —
  // "resultado parcial").
  const achados = (resultadoIesc.dados && resultadoIesc.dados.achados) || [];
  const achadosComLacuna = achados.filter((a) => a.resultado === 'lacuna_parcial');
  const analisesCobertura = [];
  let ordem = 3;
  for (const achado of achadosComLacuna) {
    // Missao ISA-FECHAMENTO-POS-HARDENING, FRENTE 1: `identidade` passa a
    // ser repassada tambem ao IOPS — sua tool agora exige autorizacao de
    // entidade (paciente dono do atendimento) antes de devolver qualquer
    // dado; sem `identidade` aqui, esta chamada devolveria
    // `IDENTIDADE_OBRIGATORIA` (mesmo padrao ja aplicado ao IESC acima).
    const resultadoIops = await executarAcaoDeAgente({
      agentId: IOPS_AGENT_ID,
      tool: NOME_TOOL_IOPS_COBERTURA,
      acao: 'analisar_cobertura_atendimento',
      nivelAcao: 'LOW',
      args: [{ identidade, atendimentoId: achado.atendimentoId, turno: achado.turno }],
      ...(opts.timeoutMs ? { timeoutMs: opts.timeoutMs } : {}),
    });
    timeline.push(Object.freeze({
      ordem: ordem++, agentId: IOPS_AGENT_ID, tool: NOME_TOOL_IOPS_COBERTURA, ok: resultadoIops.ok,
      correlationId: resultadoIops.correlationId, atendimentoId: achado.atendimentoId, turno: achado.turno,
    }));
    analisesCobertura.push(Object.freeze({
      atendimentoId: achado.atendimentoId, turno: achado.turno,
      ok: resultadoIops.ok, dados: resultadoIops.dados, erro: resultadoIops.erro, correlationId: resultadoIops.correlationId,
    }));
  }

  const algumaFalhaIops = analisesCobertura.some((a) => !a.ok);

  return Object.freeze({
    missionCorrelationId,
    estado: algumaFalhaIops ? ESTADOS_FLUXO_PACIENTE_ESCALA.PARCIAL : ESTADOS_FLUXO_PACIENTE_ESCALA.OK,
    pacienteId,
    dataStr,
    porAgente: Object.freeze({
      IPAD: resultadoIpad,
      IESC: resultadoIesc,
      IOPS: Object.freeze(analisesCobertura),
    }),
    achados,
    analisesCobertura: Object.freeze(analisesCobertura),
    timeline: Object.freeze(timeline),
  });
}
