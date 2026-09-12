// iconTools.js — Missao 015 (ICON Foundation). Aplica o Tool Registry
// (agent-os-core, Missao 007) as 5 tools de leitura do ICON — mesmo
// racional de `engineTools.js` (Missao 007, IOPS/IESC): uma tool e sempre
// uma referencia a uma funcao ja existente (aqui, as funcoes puras de
// `iconAgent.js`, que por sua vez chamam Services reais injetados), nunca
// uma reimplementacao.
//
// ORDEM DE REGISTRO (historico): antes da Missao 020, quando a ISA
// roteava uma solicitacao para um dominio de forma generica (sem
// `argsPorAgente` especifico), `isaOrchestration.js::escolherToolDeConsulta`
// escolhia SEMPRE a PRIMEIRA tool com `modo:'read'` — por isso
// `consultarContrato` era registrada primeiro. Esse comportamento LEGADO
// continua identico (ver `isaOrchestration.js`, Missao 020) para qualquer
// chamador que nao classifique intent/entidade/operacao; as demais tools
// continuam individualmente chamaveis via `chamarTool('ICON', nome, ...)`/
// `executarAcaoDeAgente` explicito.
//
// Missao 016 (Agent Identity Foundation, secao 5 — IDENTITY PROPAGATION):
// as 5 tools agora declaram `recebeIdentidade: true`, porque todas ja
// aceitavam `{ identidade, ... }` como primeiro argumento desde a Missao
// 015 (`iconAgent.js`) — a UNICA mudanca aqui e o metadado; nenhuma
// funcao de `iconAgent.js` mudou. Esse metadado e o que permite a
// `isaOrchestration.js` preencher `identidade` automaticamente quando um
// chamador da ISA nao a passa explicitamente em `argsPorAgente`,
// eliminando a duplicacao manual registrada em PD-40 (Missao 015).
//
// Missao 020 (Intent -> Tool Routing + ISA Orchestration, secao 2 — TOOL
// CAPABILITY MODEL): as 5 tools ganham `intent`/`entity`/`operation`
// (`toolRegistry.js`), todas com `entity: 'CONTRATO'` — a MESMA entidade,
// diferenciadas SOMENTE por `operation` (por isso o roteamento generico
// precisa da desambiguacao por operacao de `isaToolSelection.js`, nao so
// de entidade). Nenhuma funcao de `iconAgent.js` muda — puramente
// metadado descritivo adicional, mesma logica ja aplicada a
// `recebeIdentidade` na Missao 016.
import { registrarTool, listarToolsDoAgente } from 'agent-os-core';
import {
  consultarContrato, localizarContratos, consultarEstado, consultarVigencia, consultarPendenciasDocumentais,
} from './iconAgent.js';

export const NOMES_TOOLS_ICON = Object.freeze([
  'consultarContrato', 'localizarContratos', 'consultarEstado', 'consultarVigencia', 'consultarPendenciasDocumentais',
]);

/**
 * Registra as 5 tools reais do ICON para o agente informado (sempre
 * 'ICON' em producao; parametrizado para permitir testes isolados com um
 * agentId sintetico). Idempotente — chamar mais de uma vez nao lanca, so
 * ignora as ja registradas (mesmo padrao de `registrarToolsEngine`).
 *
 * @param {string} agentId
 * @param {{contratos: object, contratoDocumento: object}} servicos - forma
 *   real de `apps/web/src/services/contratosService.js::contratos` e
 *   `contratoDocumentoService.js` (buscarPorId/listar/buscarPorContrato/
 *   obterRevisao/checklistCompleto) — injetado pelo bootstrap
 *   (`iconIndex.js`) ou por um teste (fake).
 */
export function registrarToolsIcon(agentId, servicos) {
  const jaRegistradas = new Set(listarToolsDoAgente(agentId).map((t) => t.nome));
  const executores = {
    consultarContrato: (args) => consultarContrato(args, { servicos }),
    localizarContratos: (args) => localizarContratos(args, { servicos }),
    consultarEstado: (args) => consultarEstado(args, { servicos }),
    consultarVigencia: (args) => consultarVigencia(args, { servicos }),
    consultarPendenciasDocumentais: (args) => consultarPendenciasDocumentais(args, { servicos }),
  };
  const descricoes = {
    consultarContrato: 'contratosService.buscarPorId real — nunca reimplementado, ver docs/ai/ICON-TOOLS.md',
    localizarContratos: 'contratosService.listar real (filtro por numero/pacienteId apenas) — ver docs/ai/ICON-TOOLS.md',
    consultarEstado: 'estado (status) do contrato via contratosService.buscarPorId — ver docs/ai/ICON-TOOLS.md',
    consultarVigencia: 'vigencia_inicio/vigencia_fim + derivacao "vigente" via contratosService.buscarPorId — ver docs/ai/ICON-TOOLS.md',
    consultarPendenciasDocumentais: 'contratoDocumentoService (SDP) real — checklist de revisao, nunca reimplementado — ver docs/ai/ICON-TOOLS.md',
  };
  // Missao 020 — Tool Capability Model (ver comentario de topo do arquivo).
  const capabilities = {
    consultarContrato: { intent: 'CONSULTAR', entity: 'CONTRATO', operation: 'CONSULTAR' },
    localizarContratos: { intent: 'CONSULTAR', entity: 'CONTRATO', operation: 'LOCALIZAR' },
    consultarEstado: { intent: 'CONSULTAR', entity: 'CONTRATO', operation: 'STATUS' },
    consultarVigencia: { intent: 'CONSULTAR', entity: 'CONTRATO', operation: 'VIGENCIA' },
    consultarPendenciasDocumentais: { intent: 'CONSULTAR', entity: 'CONTRATO', operation: 'PENDENCIAS_DOCUMENTAIS' },
  };
  for (const nome of NOMES_TOOLS_ICON) {
    if (jaRegistradas.has(nome)) continue;
    registrarTool(agentId, nome, executores[nome], {
      modo: 'read', descricao: descricoes[nome], recebeIdentidade: true, ...capabilities[nome],
    });
  }
}
