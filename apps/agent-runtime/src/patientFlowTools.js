// patientFlowTools.js — Missao 018 (IPAD Foundation + primeiro fluxo
// multiagente de negocio).
//
// Registra, no Tool Registry (agent-os-core, Missao 007), as DUAS novas
// tools puramente aditivas criadas nesta missao — `identificarLacunasEscala`
// (IESC) e `analisarCoberturaAtendimento` (IOPS) — necessarias para que o
// fluxo demonstrativo `isa/isaPatientScaleFlow.js` possa invocar IESC e
// IOPS pela IDENTIDADE PROPRIA de cada um (Policy Layer + Tool Registry +
// auditoria), em vez de depender do reuso de codigo em processo unico que
// `iescAgent.js::analisarPacienteData` ja usa para seu proprio modo shadow.
//
// Mesmo racional de `engineTools.js` (Missao 007): nunca reimplementa
// nada — as duas funcoes injetadas aqui (`identificarLacunasEscala`,
// `analisarCoberturaAtendimento`) sao as MESMAS ja exportadas de
// `iescAgent.js`/`iopsAgent.js` (Missao 018), reutilizando as mesmas
// funcoes puras internas (`carregarContextoPaciente`/`classificarTurno`/
// `carregarContexto`/`avaliarTurno`) que os modos shadow originais
// (Missoes 004/006) ja usam.
import { registrarTool, listarToolsDoAgente } from 'agent-os-core';
import { identificarLacunasEscalaAutorizado } from './iescAgent.js';
import { analisarCoberturaAtendimentoAutorizado } from './iopsAgent.js';

export const NOME_TOOL_IESC_LACUNAS = 'identificarLacunasEscala';
export const NOME_TOOL_IOPS_COBERTURA = 'analisarCoberturaAtendimento';

/**
 * Registra `identificarLacunasEscala` para o IESC. `pb`/`precisaCobertura`
 * sao os MESMOS objetos ja usados por `registrarToolsEngine` (injecao de
 * dependencia, nunca um cliente/engine novo).
 */
export function registrarToolLacunasEscala(agentId, { pb, precisaCobertura }) {
  if (listarToolsDoAgente(agentId).some((t) => t.nome === NOME_TOOL_IESC_LACUNAS)) return;
  registrarTool(
    agentId,
    NOME_TOOL_IESC_LACUNAS,
    // Missao POS-053-I (Hardening de Seguranca de Identidade, FRENTE 1):
    // antes desta missao, esta tool chamava `identificarLacunasEscala`
    // (iescAgent.js) diretamente, sem `identidade` e sem nenhuma
    // autorizacao de entidade — um roteamento de dominio unico ("verifique
    // a escala do paciente X") chegava aqui com QUALQUER pacienteId, de
    // QUALQUER identidade, sem checagem. `identificarLacunasEscalaAutorizado`
    // aplica a MESMA autorizacao de entidade ja usada por IPAD/ICON/ICRM
    // (`iescAuthorization.js::autorizarAcessoEscalaPaciente`) antes de ler
    // qualquer dado do paciente — `recebeIdentidade: true` abaixo garante
    // que `isaOrchestration.js::construirArgsComIdentidade` preencha
    // `identidade` automaticamente quando o chamador nao a passar
    // explicitamente (mesmo mecanismo ja usado por IPAD/ICON, Missao 016).
    ({ identidade, pacienteId, dataStr }) => identificarLacunasEscalaAutorizado({ identidade, pb, precisaCobertura, pacienteId, dataStr }),
    {
      modo: 'read',
      descricao: 'iescAgent.identificarLacunasEscalaAutorizado real (leitura, sem escrita, autorizacao de entidade obrigatoria) — ver docs/ai/MULTIAGENT-PATIENT-SCALE-FLOW.md',
      recebeIdentidade: true,
    }
  );
}

/**
 * Registra `analisarCoberturaAtendimento` para o IOPS. `pb`/`ce` sao os
 * MESMOS objetos ja usados por `registrarToolsEngine`.
 */
export function registrarToolAnaliseCobertura(agentId, { pb, ce }) {
  if (listarToolsDoAgente(agentId).some((t) => t.nome === NOME_TOOL_IOPS_COBERTURA)) return;
  registrarTool(
    agentId,
    NOME_TOOL_IOPS_COBERTURA,
    // Missao ISA-FECHAMENTO-POS-HARDENING (FRENTE 1 — IOPS Authorization):
    // antes desta missao, esta tool chamava `analisarCoberturaAtendimento`
    // (iopsAgent.js) diretamente, sem `identidade` e sem nenhuma
    // autorizacao de entidade — nem sequer declarava `recebeIdentidade`
    // (mesmo gap estrutural ja corrigido no IESC pela Missao POS-053-I).
    // `analisarCoberturaAtendimentoAutorizado` aplica a MESMA autorizacao
    // de entidade ja usada por IPAD/ICON/ICRM/IESC
    // (`iopsAuthorization.js::autorizarAcessoCoberturaPaciente`) antes de
    // ler qualquer dado do atendimento/paciente — `recebeIdentidade: true`
    // abaixo garante que `isaOrchestration.js::construirArgsComIdentidade`
    // preencha `identidade` automaticamente quando o chamador nao a
    // passar explicitamente (mesmo mecanismo ja usado por IPAD/ICON/IESC).
    ({ identidade, atendimentoId, turno }) => analisarCoberturaAtendimentoAutorizado({ identidade, pb, ce, atendimentoId, turno }),
    {
      modo: 'read',
      descricao: 'iopsAgent.analisarCoberturaAtendimentoAutorizado real (leitura, sem escrita, autorizacao de entidade obrigatoria) — ver docs/ai/MULTIAGENT-PATIENT-SCALE-FLOW.md',
      recebeIdentidade: true,
    }
  );
}
