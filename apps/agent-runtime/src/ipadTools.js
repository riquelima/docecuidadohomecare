// ipadTools.js — Missao 018 (IPAD Foundation). Aplica o Tool Registry
// (agent-os-core, Missao 007) as 5 tools de leitura do IPAD — mesmo
// racional de `iconTools.js` (Missao 015): uma tool e sempre uma
// referencia a uma funcao ja existente (aqui, as funcoes puras de
// `ipadAgent.js`, que por sua vez chamam Services reais injetados), nunca
// uma reimplementacao.
//
// Missao 018 (enunciado, secao 6 — TOOL GOVERNANCE): as 5 tools declaram
// `recebeIdentidade: true` desde o primeiro dia (mesmo padrao ja adotado
// pelo ICON na Missao 016) — todas ja aceitam `{ identidade, ... }` como
// primeiro argumento (`ipadAgent.js`). Isso permite que
// `isaOrchestration.js` (Missao 016) preencha `identidade` automaticamente
// quando um chamador da ISA nao a passa explicitamente — mesma propagacao
// ja usada pelo ICON, zero codigo novo na ISA.
//
// Missao 020 (Intent -> Tool Routing + ISA Orchestration, secao 2 — TOOL
// CAPABILITY MODEL): as 5 tools ganham `intent`/`entity`/`operation`
// (`toolRegistry.js`), todas com `entity: 'PACIENTE'`, diferenciadas por
// `operation` — mesma logica ja aplicada ao ICON. Antes desta missao, o
// IPAD nao tinha NENHUMA cobertura de selecao generica via ISA (seu unico
// caminho ISA-level e o fluxo dedicado `isaPatientScaleFlow.js`, que chama
// `executarAcaoDeAgente` diretamente por nome de tool e continua
// INALTERADO/nao afetado por esta missao) — esta e a PRIMEIRA vez que o
// IPAD se torna elegivel ao roteamento generico `INTENT+ENTIDADE ->
// AGENT -> TOOL`. Nenhuma funcao de `ipadAgent.js` muda — puramente
// metadado descritivo adicional.
import { registrarTool, listarToolsDoAgente } from 'agent-os-core';
import {
  consultarPaciente, localizarPaciente, consultarStatusPaciente, consultarDadosAutorizados, consultarPendencias,
} from './ipadAgent.js';

export const NOMES_TOOLS_IPAD = Object.freeze([
  'consultarPaciente', 'localizarPaciente', 'consultarStatusPaciente', 'consultarDadosAutorizados', 'consultarPendencias',
]);

/**
 * Registra as 5 tools reais do IPAD para o agente informado (sempre
 * 'IPAD' em producao; parametrizado para permitir testes isolados com um
 * agentId sintetico). Idempotente — chamar mais de uma vez nao lanca, so
 * ignora as ja registradas (mesmo padrao de `registrarToolsIcon`).
 *
 * @param {string} agentId
 * @param {{pacientes: object, documentoVinculos: object}} servicos - forma
 *   real de `apps/web/src/services/pacientesService.js` (namespace de
 *   funcoes: buscarPorId, listar, ...) e
 *   `documentoVinculosService.js::listarPorEntidade` — injetado pelo
 *   bootstrap (`ipadIndex.js`) ou por um teste (fake).
 */
export function registrarToolsIpad(agentId, servicos) {
  const jaRegistradas = new Set(listarToolsDoAgente(agentId).map((t) => t.nome));
  const executores = {
    consultarPaciente: (args) => consultarPaciente(args, { servicos }),
    localizarPaciente: (args) => localizarPaciente(args, { servicos }),
    consultarStatusPaciente: (args) => consultarStatusPaciente(args, { servicos }),
    consultarDadosAutorizados: (args) => consultarDadosAutorizados(args, { servicos }),
    consultarPendencias: (args) => consultarPendencias(args, { servicos }),
  };
  const descricoes = {
    consultarPaciente: 'pacientesService.buscarPorId real (resumo nao-sensivel) — nunca reimplementado, ver docs/ai/IPAD-TOOLS.md',
    localizarPaciente: 'pacientesService.buscarPorId real (pacienteId ja resolvido) OU pacientesService.listar real com filtro exato codigo="PAC-NNNNN" (Missao 052-D, Patient Entity Resolution) — ver docs/ai/IPAD-TOOLS.md',
    consultarStatusPaciente: 'status (pacientes.status) via pacientesService.buscarPorId — ver docs/ai/IPAD-TOOLS.md',
    consultarDadosAutorizados: 'subconjunto nao-sensivel de pacientes via pacientesService.buscarPorId — ver docs/ai/IPAD-TOOLS.md',
    consultarPendencias: 'documentoVinculosService.listarPorEntidade("pacientes", id) real — ver docs/ai/IPAD-TOOLS.md',
  };
  // Missao 020 — Tool Capability Model (ver comentario de topo do arquivo).
  const capabilities = {
    consultarPaciente: { intent: 'CONSULTAR', entity: 'PACIENTE', operation: 'CONSULTAR' },
    localizarPaciente: { intent: 'CONSULTAR', entity: 'PACIENTE', operation: 'LOCALIZAR' },
    consultarStatusPaciente: { intent: 'CONSULTAR', entity: 'PACIENTE', operation: 'STATUS' },
    consultarDadosAutorizados: { intent: 'CONSULTAR', entity: 'PACIENTE', operation: 'DADOS_AUTORIZADOS' },
    consultarPendencias: { intent: 'CONSULTAR', entity: 'PACIENTE', operation: 'PENDENCIAS' },
  };
  for (const nome of NOMES_TOOLS_IPAD) {
    if (jaRegistradas.has(nome)) continue;
    registrarTool(agentId, nome, executores[nome], {
      modo: 'read', descricao: descricoes[nome], recebeIdentidade: true, ...capabilities[nome],
    });
  }
}
