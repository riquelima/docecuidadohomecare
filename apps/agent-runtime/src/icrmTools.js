// icrmTools.js — Missao 019 (ICRM Foundation). Aplica o Tool Registry
// (agent-os-core, Missao 007) as 6 tools de leitura do ICRM — mesmo
// racional de `iconTools.js`/`ipadTools.js`: uma tool e sempre uma
// referencia a uma funcao ja existente (aqui, as funcoes puras de
// `icrmAgent.js`, que por sua vez chamam Services reais injetados), nunca
// uma reimplementacao.
//
// ORDEM DE REGISTRO (historico): antes da Missao 020, quando a ISA
// roteava uma solicitacao para o dominio CRM de forma generica (sem
// `argsPorAgente` especifico), `isaOrchestration.js::escolherToolDeConsulta`
// escolhia SEMPRE a PRIMEIRA tool com `modo:'read'` — por isso
// `consultarLead` era registrada primeiro. Esse comportamento LEGADO
// continua identico (ver `isaOrchestration.js`, Missao 020) para qualquer
// chamador que nao classifique intent/entidade/operacao; as demais tools
// continuam individualmente chamaveis via `chamarTool('ICRM', nome,
// ...)`/`executarAcaoDeAgente` explicito.
//
// Todas as 8 tools declaram `recebeIdentidade: true` desde o primeiro dia
// (mesmo padrao ja adotado por ICON/IPAD) — todas ja aceitam `{ identidade,
// ... }` como primeiro argumento (`icrmAgent.js`). Isso permite que
// `isaOrchestration.js` preencha `identidade` automaticamente quando um
// chamador da ISA nao a passa explicitamente.
//
// Missao 020 (Intent -> Tool Routing + ISA Orchestration, secao 2 — TOOL
// CAPABILITY MODEL): as 6 tools de leitura ganham `intent`/`entity`/
// `operation` (`toolRegistry.js`) — QUATRO entidades distintas (LEAD/
// ESTUDO_COMERCIAL/PROPOSTA/HISTORICO_COMERCIAL), com tres tools de LEAD
// diferenciadas por `operation` (mesma logica ja aplicada ao ICON/IPAD).
// Este e exatamente o caso motivador de PD-49 (Missao 019): "qual o
// status desse lead?" e "consultar o lead" SO se distinguem corretamente
// quando a tool e escolhida por operacao, nao pela ordem de registro.
// Nenhuma funcao de `icrmAgent.js` muda — puramente metadado descritivo
// adicional.
//
// Missao 045 (ISA Conversational Write Enablement, Frente A):
// `atualizarObservacoesLead` GANHA Tool Capability Model
// (`intent:'ALTERAR', entity:'LEAD', operation:'ATUALIZAR'`) —
// deliberadamente omitido desde a Missao 041 (Frente B) ate esta missao
// (ver auditoria de prontidao da Missao 044, secao 3 — "WRITE CAPABILITY
// VISIBILITY"). Decisao explicita do responsavel do projeto: tornar esta
// UNICA escrita roteavel por linguagem natural. Nenhuma funcao de
// `icrmAgent.js` muda, nenhum novo executor, nenhum novo Service —
// puramente metadado, exatamente como a extensao ja aplicada as 6 tools
// de leitura na Missao 020. `intent:'ALTERAR'` e o unico intent ALTERAR
// hoje registrado em qualquer tool do ICRM — isso ja basta, sozinho, para
// que `isaToolSelection.js::selecionarToolPorCapability` produza
// candidatas.length===1 (nenhuma das 7 tools de leitura declara
// `intent:'ALTERAR'`), sem depender de desambiguacao por `operation`.
// `operation:'ATUALIZAR'` e incluido mesmo assim, pela mesma disciplina
// de 3 eixos ja usada nas demais tools (nunca um metadado parcial) e como
// protecao futura, caso uma segunda tool de escrita para LEAD seja
// registrada um dia (ex.: excluir observacao) e passe a exigir
// desambiguacao por operacao tambem.
import { registrarTool, listarToolsDoAgente } from 'agent-os-core';
import {
  consultarLead, localizarLead, consultarStatusLead, consultarEstudoComercial, consultarProposta, consultarHistoricoComercial,
  localizarPropostasPorLead, atualizarObservacoesLead,
} from './icrmAgent.js';

export const NOMES_TOOLS_ICRM = Object.freeze([
  'consultarLead', 'localizarLead', 'consultarStatusLead', 'consultarEstudoComercial', 'consultarProposta', 'consultarHistoricoComercial',
  // Missao 035 (Workflow Preconditions) — 7a tool, ver icrmAgent.js para
  // o racional completo (nenhuma capacidade nova de fato, so exposicao
  // de um filtro que o Service ja suportava).
  'localizarPropostasPorLead',
  // Missao 041, Frente B — 8a tool, a PRIMEIRA ESCRITA real da ISA. Ver
  // `icrmAgent.js::atualizarObservacoesLead` e docs/ai/ISA-GOVERNED-WRITE.md
  // para o racional completo. A partir da Missao 045 (Frente A) RECEBE
  // Tool Capability Model (intent/entity/operation) abaixo — ver
  // comentario de topo do arquivo e o objeto `capabilities` no loop de
  // registro.
  'atualizarObservacoesLead',
]);

/**
 * Registra as 6 tools reais do ICRM para o agente informado (sempre
 * 'ICRM' em producao; parametrizado para permitir testes isolados com um
 * agentId sintetico). Idempotente — chamar mais de uma vez nao lanca, so
 * ignora as ja registradas (mesmo padrao de `registrarToolsIcon`/
 * `registrarToolsIpad`).
 *
 * @param {string} agentId
 * @param {{leads: object, estudosComerciais: object, propostas: object, timeline: object}} servicos
 *   - forma real de `apps/web/src/services/leadService.js`
 *   (buscarPorId/listar), `estudoComercialService.js` (buscarPorId),
 *   `proposalsService.js::propostas` (buscarPorId) e
 *   `timelineService.js` (listarPorEntidade) — injetado pelo bootstrap
 *   (`icrmIndex.js`) ou por um teste (fake).
 */
export function registrarToolsIcrm(agentId, servicos) {
  const jaRegistradas = new Set(listarToolsDoAgente(agentId).map((t) => t.nome));
  const executores = {
    consultarLead: (args) => consultarLead(args, { servicos }),
    localizarLead: (args) => localizarLead(args, { servicos }),
    consultarStatusLead: (args) => consultarStatusLead(args, { servicos }),
    consultarEstudoComercial: (args) => consultarEstudoComercial(args, { servicos }),
    consultarProposta: (args) => consultarProposta(args, { servicos }),
    consultarHistoricoComercial: (args) => consultarHistoricoComercial(args, { servicos }),
    localizarPropostasPorLead: (args) => localizarPropostasPorLead(args, { servicos }),
    atualizarObservacoesLead: (args) => atualizarObservacoesLead(args, { servicos }),
  };
  const descricoes = {
    consultarLead: 'leadService.buscarPorId real (resumo nao-sensivel) — nunca reimplementado, ver docs/ai/ICRM-TOOLS.md',
    localizarLead: 'leadService.buscarPorId/listar real, restrito a identidade interna — ver docs/ai/ICRM-TOOLS.md',
    consultarStatusLead: 'status (leads.status) via leadService.buscarPorId — ver docs/ai/ICRM-TOOLS.md',
    consultarEstudoComercial: 'estudoComercialService.buscarPorId real (resumo nao-sensivel) — ver docs/ai/ICRM-TOOLS.md',
    consultarProposta: 'proposalsService.propostas.buscarPorId real (resumo nao-sensivel; unico caminho PROPRIO externo do dominio) — ver docs/ai/ICRM-TOOLS.md',
    consultarHistoricoComercial: 'timelineService.listarPorEntidade real (contagem apenas) — ver docs/ai/ICRM-TOOLS.md',
    localizarPropostasPorLead: 'proposalsService.propostas.listar real (filter lead_id, restrito a identidade interna) — Missao 035, ver docs/ai/WORKFLOW-PRECONDITIONS.md',
    atualizarObservacoesLead: 'leadService.atualizarLead real (SOMENTE campo observacoes), restrito a identidade interna, idempotencia via chave de escrita do chamador (agent-os-core::construirIdempotencyKeyEscrita) — Missao 041 Frente B; roteavel por linguagem natural desde a Missao 045 Frente A — ver docs/ai/ISA-GOVERNED-WRITE.md',
  };
  // Missao 020 — Tool Capability Model (ver comentario de topo do arquivo).
  // Missao 045, Frente A — `atualizarObservacoesLead` deixa de ser a
  // unica excecao SEM capability (ver comentario de topo do arquivo).
  const capabilities = {
    consultarLead: { intent: 'CONSULTAR', entity: 'LEAD', operation: 'CONSULTAR' },
    localizarLead: { intent: 'CONSULTAR', entity: 'LEAD', operation: 'LOCALIZAR' },
    consultarStatusLead: { intent: 'CONSULTAR', entity: 'LEAD', operation: 'STATUS' },
    consultarEstudoComercial: { intent: 'CONSULTAR', entity: 'ESTUDO_COMERCIAL', operation: 'CONSULTAR' },
    consultarProposta: { intent: 'CONSULTAR', entity: 'PROPOSTA', operation: 'CONSULTAR' },
    consultarHistoricoComercial: { intent: 'CONSULTAR', entity: 'HISTORICO_COMERCIAL', operation: 'CONSULTAR' },
    localizarPropostasPorLead: { intent: 'CONSULTAR', entity: 'PROPOSTA', operation: 'LOCALIZAR' },
    // Missao 045, Frente E (GOVERNANCE/RISCO): `nivelAcao: 'LOW'` declarado
    // EXPLICITAMENTE aqui (Tool Capability Model), nao mais implicito via
    // literal do chamador (`isaCore.js`). Classificacao pelo teste objetivo
    // de docs/ai/ISA-RISK-MODEL.md §1: (1) irreversivel/impacto
    // financeiro/lote/seguranca-RBAC? NAO -- 1 campo de texto (`observacoes`)
    // em 1 lead, sobrescrevivel, sem custo; (2) impacto financeiro direto,
    // dado clinico/pessoal de paciente, ou muda ciclo de vida formal da
    // entidade (ex.: `status`)? NAO -- `observacoes` e nota comercial livre,
    // `CAMPOS_PERMITIDOS_ATUALIZAR_LEAD` (icrmAgent.js) bloqueia
    // explicitamente qualquer outro campo, inclusive `status`; lead !=
    // paciente (dominio comercial, nao clinico); (3) escrita operacional
    // dentro de policy com limiar numerico? NAO -- sem limiar, escrita
    // direta apos autorizacao de identidade; (4) nenhuma das anteriores
    // (reversivel, sem impacto financeiro/clinico) => LOW. Mesma conclusao
    // ja registrada em DECISIONS.md D-320 (Missao 041) -- aqui apenas
    // formalizada como metadado da capability, nao mais um literal solto em
    // `isaCore.js`. Alem disso, `autonomiaAtual` do ICRM (icrmFoundation.js)
    // e 'LOW' -- qualquer valor acima disso tornaria esta capability
    // inteira inalcancavel via `policyLayer.js::autorizarExecucaoAutomatica`,
    // entao LOW e tambem o UNICO valor operacionalmente viavel hoje, nao so
    // o teoricamente correto.
    atualizarObservacoesLead: {
      intent: 'ALTERAR', entity: 'LEAD', operation: 'ATUALIZAR', nivelAcao: 'LOW',
    },
  };
  for (const nome of NOMES_TOOLS_ICRM) {
    if (jaRegistradas.has(nome)) continue;
    const modo = nome === 'atualizarObservacoesLead' ? 'write' : 'read';
    registrarTool(agentId, nome, executores[nome], {
      modo, descricao: descricoes[nome], recebeIdentidade: true, ...capabilities[nome],
    });
  }
}
