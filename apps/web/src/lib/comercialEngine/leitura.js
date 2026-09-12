/**
 * comercialEngine/leitura.js
 *
 * TASK-FIN-001 — API pública oficial de LEITURA do domínio Comercial. Preparação
 * para a Sprint Financeira: os motores de cálculo que hoje leem campos legados de
 * `pacientes` (IMPACT-001) vão precisar, na Fase 2 do PLANO_MIGRACAO_COMERCIAL, de
 * uma forma única de perguntar "qual é o contrato/configuração vigente deste
 * paciente?" — esta é essa forma.
 *
 * TASK-FIN-003 — adiciona `buscarConfiguracoesComerciais(pacienteIds)`: versão EM
 * LOTE de `validarConfiguracaoComercial`, para consumidores que hoje iterariam
 * sobre uma lista de pacientes chamando a API individual N vezes (Dashboard,
 * PacientesSection, geração de escala) — um padrão N+1 que ainda não foi corrigido
 * porque, até esta tarefa, não existia uma API em lote para substituí-lo. Esta
 * tarefa NÃO migra nenhum desses consumidores — apenas disponibiliza a API.
 *
 * Nenhum consumidor novo deve consultar `contratos`/`config_faturamento`
 * diretamente para descobrir a configuração vigente — deve chamar uma das funções
 * abaixo. As funções de escrita do engine (`index.js`) também reutilizam estas
 * mesmas funções, para não duplicar a consulta/filtro em dois lugares.
 *
 * Não conhece React, componentes, telas, Financial Engine, Competências,
 * Recebimentos, Pagamentos, Workflow ou Document Engine. Não corrige nenhuma
 * inconsistência automaticamente — apenas relata, com código de erro padronizado
 * (`contrato duplicado`/`config duplicada`) ou resultado consistente (`sucesso`
 * com um `status` explícito, ver `STATUS_CONFIG_COMERCIAL`).
 *
 * Estrutura interna deste arquivo (de baixo nível para alto nível):
 *   1. Consultas cruas (I/O)             — só monta filtro e chama o serviço.
 *   2. Regras de decisão (puras, sem I/O) — interpretam listas já buscadas.
 *   3. API pública individual             — 1 paciente por chamada.
 *   4. API pública em lote (TASK-FIN-003) — N pacientes em 2 consultas totais.
 * As regras da seção 2 são a ÚNICA cópia de cada decisão de negócio — tanto a
 * API individual quanto a API em lote chamam as mesmas funções, nunca reescrevem
 * a lógica.
 */

import { contratos as contratosSvc } from '@/services/contratosService';
import { configFaturamento as cfSvc } from '@/services/financeiroService';
import { CE_ERROR_CODES, CE_MESSAGES, STATUS_CONFIG_COMERCIAL } from './errorCodes';

const hoje = () => new Date().toISOString().slice(0, 10);

// Mesmo helper de resultado estruturado usado em index.js (mensagem sempre cai no
// texto padrão de CE_MESSAGES quando o chamador não passa uma mensagem específica).
const erro = (codigo, mensagemExtra, detalhes = {}) => ({
  ok: false,
  erro: { codigo, mensagem: mensagemExtra || CE_MESSAGES[codigo], ...detalhes },
});
const sucesso = (dados) => ({ ok: true, ...dados });

// ─────────────────────────────────────────────────────────────────────────
// 1. Consultas cruas (I/O) — sem interpretação de resultado.
// ─────────────────────────────────────────────────────────────────────────

/**
 * Único lugar do engine que monta o filtro de "contratos vigentes de um
 * paciente" — semântica estrita, usada por quem precisa CONFIAR no contrato
 * para calcular/validar (financialEngine, validarConfiguracaoComercial,
 * buscarConfiguracaoComercial). Nunca usar para decidir criar vs. atualizar
 * em `sincronizarContrato` — ver `consultarContratosAbertos` para essa outra
 * responsabilidade (Fase C, Achado 3, 2026-07-14).
 */
async function consultarContratosAtivos(pacienteId) {
  return contratosSvc.listar({
    filter: `paciente_id = "${pacienteId}" && status = "vigente"`,
    sort: '-created',
  });
}

/**
 * Fase C (Achado 3, 2026-07-14) — separação de responsabilidades dentro do
 * que antes era um único conceito ("contrato ativo"). Esta consulta monta o
 * filtro de "contrato ABERTO de um paciente": qualquer estado não-terminal
 * (rascunho/enviado/assinado/vigente/suspenso — exclui apenas `encerrado`).
 *
 * Contexto do porquê existe: `sincronizarContrato`/`criarContratoCompleto`/
 * `atualizarContratoCompleto` usavam `consultarContratosAtivos` (vigente-only)
 * para decidir "este paciente já tem contrato → atualizo" vs. "não tem →
 * crio um novo". Como o ciclo de vida oficial do contrato SEMPRE nasce
 * `rascunho` (workflowExecutor.criarContratoRascunhoWF; e, desde a correção
 * do Achado 2, também `criarContratoCompleto`) e só vira `vigente` depois de
 * revisão/assinatura, esse filtro nunca encontrava o contrato recém-criado
 * na próxima sincronização — cada edição subsequente do paciente concluía
 * "sem contrato" e criava um SEGUNDO contrato rascunho, e assim por diante.
 * Esta consulta corrige exclusivamente essa decisão de dedupe — nunca deve
 * ser usada por um consumidor que precisa de confiança financeira/comercial
 * (esses continuam por `consultarContratosAtivos`, sem nenhuma mudança de
 * comportamento).
 */
async function consultarContratosAbertos(pacienteId) {
  return contratosSvc.listar({
    filter: `paciente_id = "${pacienteId}" && status != "encerrado"`,
    sort: '-created',
  });
}

/** Único lugar do engine que monta o filtro de "config_faturamento ativa de um
 *  contrato". */
async function consultarConfigsAtivas(contratoId) {
  return cfSvc.listarPorContratos(`contrato_id = "${contratoId}" && ativo = true`);
}

/**
 * TASK-FIN-003 — variante EM LOTE: todos os contratos ativos de TODOS os
 * pacientes informados, em uma única requisição (mesmo padrão de filtro `||`
 * já usado em ConfigFinanceiraPage — PERF-N+1-002). Mesma condição de negócio
 * de `consultarContratosAtivos` (status = "ativo"), só que para vários
 * pacientes de uma vez — não é um filtro novo, é o mesmo filtro repetido em OR.
 */
async function consultarContratosAtivosEmLote(pacienteIds) {
  const filtroPacientes = pacienteIds.map(id => `paciente_id = "${id}"`).join(' || ');
  return contratosSvc.listar({
    filter: `(${filtroPacientes}) && status = "vigente"`,
    sort: '-created',
  });
}

/**
 * TASK-FIN-003 — variante EM LOTE: todas as config_faturamento ativas de TODOS
 * os contratos informados, em uma única requisição. Mesma condição de negócio
 * de `consultarConfigsAtivas` (ativo = true), repetida em OR para vários
 * contratos.
 */
async function consultarConfigsAtivasEmLote(contratoIds) {
  if (contratoIds.length === 0) return [];
  const filtroContratos = contratoIds.map(id => `contrato_id = "${id}"`).join(' || ');
  return cfSvc.listarPorContratos(`(${filtroContratos}) && ativo = true`);
}

// ─────────────────────────────────────────────────────────────────────────
// 2. Regras de decisão (puras, sem I/O) — interpretam listas já buscadas.
//    Única cópia de cada regra — reutilizada pela API individual E em lote.
// ─────────────────────────────────────────────────────────────────────────

/**
 * A partir da lista de contratos ativos JÁ BUSCADA de um único paciente,
 * decide o resultado padronizado.
 * - 0 contratos → `{ ok: true, contrato: null }` (estado legítimo, ex.: pré-cadastro).
 * - 1 contrato  → `{ ok: true, contrato }`.
 * - 2+ contratos → `{ ok: false, erro: { codigo: COM003, ... } }` (inconsistência,
 *   não corrigida automaticamente).
 */
function interpretarContratosAtivos(contratosDoPaciente) {
  if (contratosDoPaciente.length > 1) {
    return erro(CE_ERROR_CODES.COM003, null, { contratosAtivos: contratosDoPaciente.map(c => c.id) });
  }
  return sucesso({ contrato: contratosDoPaciente[0] || null });
}

/**
 * A partir da lista de configs ativas JÁ BUSCADA de um único contrato, decide
 * o resultado padronizado.
 * - 0 configs → `{ ok: true, config: null }` (contrato ainda não configurado).
 * - 1 config  → `{ ok: true, config }`.
 * - 2+ configs → `{ ok: false, erro: { codigo: COM008, ... } }` (inconsistência,
 *   não corrigida automaticamente).
 */
function interpretarConfigsAtivas(configsDoContrato, contratoId) {
  if (configsDoContrato.length > 1) {
    return erro(CE_ERROR_CODES.COM008, null, { contratoId, configsAtivas: configsDoContrato.map(c => c.id) });
  }
  return sucesso({ config: configsDoContrato[0] || null });
}

/**
 * A partir de `{contrato, config}` JÁ RESOLVIDOS (sem I/O), decide o `status`
 * final e o `utilizavel` (`true` só quando `status === OK`). Ordem de
 * verificação já embutida na sequência de ifs: sem contrato → sem config →
 * config vencida → OK.
 *
 * O `status` retornado É o motivo do fallback quando `utilizavel: false`
 * (SEM_CONTRATO / CONTRATO_SEM_CONFIG / CONFIG_VENCIDA). Quando o resultado é
 * de erro por inconsistência (COM003/COM008, ver funções acima), o motivo do
 * fallback é `erro.codigo`/`erro.mensagem`.
 */
function interpretarStatusFinal(contrato, config) {
  if (!contrato) {
    return sucesso({ status: STATUS_CONFIG_COMERCIAL.SEM_CONTRATO, utilizavel: false, contrato: null, config: null });
  }
  if (!config) {
    return sucesso({ status: STATUS_CONFIG_COMERCIAL.CONTRATO_SEM_CONFIG, utilizavel: false, contrato, config: null });
  }
  const vencida = config.vigencia_fim && config.vigencia_fim < hoje();
  if (vencida) {
    return sucesso({ status: STATUS_CONFIG_COMERCIAL.CONFIG_VENCIDA, utilizavel: false, contrato, config });
  }
  return sucesso({ status: STATUS_CONFIG_COMERCIAL.OK, utilizavel: true, contrato, config });
}

// ─────────────────────────────────────────────────────────────────────────
// 3. API pública — leitura individual (TASK-FIN-001).
//    Comportamento idêntico ao anterior — apenas reescrita por cima das
//    regras extraídas na seção 2, para eliminar a duplicação com a leitura
//    em lote (seção 4).
// ─────────────────────────────────────────────────────────────────────────

/**
 * Busca o contrato VIGENTE de um paciente. Semântica estrita — só retorna
 * contrato com `status = "vigente"` de verdade. Esta é a função para
 * qualquer consumidor que precisa confiar no contrato para calcular ou
 * validar (financialEngine, `validarConfiguracaoComercial`,
 * `buscarConfiguracaoComercial`) — comportamento preservado integralmente
 * pela separação da Fase C (Achado 3). Nunca usar para decidir criar vs.
 * atualizar contrato — ver `buscarContratoParaSincronizacao`.
 * - Sem contrato vigente → `{ ok: true, contrato: null }` (estado legítimo, ex.: pré-cadastro).
 * - 1 contrato vigente → `{ ok: true, contrato }`.
 * - 2+ contratos vigentes → `{ ok: false, erro: { codigo: COM003, ... } }` (inconsistência,
 *   não corrigida automaticamente).
 */
export async function buscarContratoAtivo(pacienteId) {
  if (!pacienteId) return erro(CE_ERROR_CODES.COM007);

  let ativos;
  try {
    ativos = await consultarContratosAtivos(pacienteId);
  } catch (e) {
    return erro(CE_ERROR_CODES.COM006, `Falha ao buscar contrato ativo: ${e.message}`);
  }
  return interpretarContratosAtivos(ativos);
}

/**
 * Fase C (Achado 3, 2026-07-14) — busca o contrato ABERTO mais recente de um
 * paciente (qualquer estado não-terminal, exclui apenas `encerrado`). Uso
 * EXCLUSIVO de `sincronizarContrato`/`criarContratoCompleto`/
 * `atualizarContratoCompleto` (`index.js`), para decidir "este paciente já
 * tem um contrato em andamento para atualizar, ou preciso criar um novo?".
 *
 * Nunca usar para liberar cálculo financeiro ou validação comercial — para
 * essa semântica (exige `vigente` de verdade), usar `buscarContratoAtivo`.
 * Reaproveita a mesma regra de decisão (`interpretarContratosAtivos`) que a
 * versão vigente-only — a única diferença é a consulta crua por trás.
 * - Sem contrato aberto → `{ ok: true, contrato: null }` (cria um novo).
 * - 1 contrato aberto → `{ ok: true, contrato }` (atualiza este).
 * - 2+ contratos abertos → `{ ok: false, erro: { codigo: COM003, ... } }` (inconsistência,
 *   não corrigida automaticamente — mesmo tratamento de duplicidade já usado
 *   para o caso vigente).
 */
export async function buscarContratoParaSincronizacao(pacienteId) {
  if (!pacienteId) return erro(CE_ERROR_CODES.COM007);

  let abertos;
  try {
    abertos = await consultarContratosAbertos(pacienteId);
  } catch (e) {
    return erro(CE_ERROR_CODES.COM006, `Falha ao buscar contrato aberto para sincronização: ${e.message}`);
  }
  return interpretarContratosAtivos(abertos);
}

/**
 * Busca a configuração de faturamento ativa de um contrato já conhecido.
 * - Sem config → `{ ok: true, config: null }` (contrato ainda não configurado).
 * - 1 config ativa → `{ ok: true, config }`.
 * - 2+ configs ativas → `{ ok: false, erro: { codigo: COM008, ... } }` (inconsistência,
 *   não corrigida automaticamente).
 */
export async function buscarConfigAtivaPorContrato(contratoId) {
  if (!contratoId) return erro(CE_ERROR_CODES.COM007, 'contratoId é obrigatório.');

  let configs;
  try {
    configs = await consultarConfigsAtivas(contratoId);
  } catch (e) {
    return erro(CE_ERROR_CODES.COM006, `Falha ao buscar configuração ativa: ${e.message}`);
  }
  return interpretarConfigsAtivas(configs, contratoId);
}

/**
 * Busca contrato ativo + configuração de faturamento ativa de um paciente, em uma
 * única chamada — o ponto de entrada que a maioria dos futuros consumidores do
 * Financeiro deve usar. Reutiliza `buscarContratoAtivo`/`buscarConfigAtivaPorContrato`
 * — não recria nenhum filtro.
 */
export async function buscarConfiguracaoComercial(pacienteId) {
  const resContrato = await buscarContratoAtivo(pacienteId);
  if (!resContrato.ok) return resContrato; // COM007/COM006/COM003

  if (!resContrato.contrato) {
    return sucesso({ contrato: null, config: null });
  }

  const resConfig = await buscarConfigAtivaPorContrato(resContrato.contrato.id);
  if (!resConfig.ok) return resConfig; // COM007/COM006/COM008

  return sucesso({ contrato: resContrato.contrato, config: resConfig.config });
}

/**
 * Valida se a configuração comercial de um paciente está consistente e pronta para
 * uso por um motor de cálculo (`utilizavel: true` só quando status === OK).
 * Nunca corrige nada — apenas relata o estado encontrado. Ordem de verificação:
 * contrato duplicado (erro) → sem contrato (estado) → sem config (estado) →
 * config duplicada (erro) → config vencida (estado) → OK.
 */
export async function validarConfiguracaoComercial(pacienteId) {
  const resContrato = await buscarContratoAtivo(pacienteId);
  if (!resContrato.ok) return resContrato; // COM007/COM006/COM003

  if (!resContrato.contrato) {
    return interpretarStatusFinal(null, null);
  }

  const resConfig = await buscarConfigAtivaPorContrato(resContrato.contrato.id);
  if (!resConfig.ok) return resConfig; // COM007/COM006/COM008

  return interpretarStatusFinal(resContrato.contrato, resConfig.config);
}

// ─────────────────────────────────────────────────────────────────────────
// 4. API pública — leitura em lote (TASK-FIN-003).
// ─────────────────────────────────────────────────────────────────────────

/**
 * Versão EM LOTE de `validarConfiguracaoComercial()` — para consumidores que
 * processam listas inteiras de pacientes (Dashboard, PacientesSection, geração
 * de escala) e que, chamando a API individual uma vez por paciente, cairiam em
 * um padrão N+1 (2 consultas × N pacientes). Esta tarefa (TASK-FIN-003) NÃO
 * migra nenhum desses consumidores — apenas disponibiliza a API para migrações
 * futuras.
 *
 * Executa exatamente 2 consultas no total, independentemente de quantos
 * pacientes forem informados:
 *   1. todos os contratos ativos de todos os pacientes pedidos (1 filtro OR);
 *   2. todas as configs ativas dos contratos únicos encontrados na consulta 1
 *      (1 filtro OR). Pacientes sem contrato, ou com contrato duplicado
 *      (COM003), não entram nesta segunda consulta — não há um único
 *      contrato_id válido para eles.
 *
 * Reutiliza integralmente `interpretarContratosAtivos`/`interpretarConfigsAtivas`/
 * `interpretarStatusFinal` — as MESMAS regras de decisão usadas pela API
 * individual (seção 3). Nenhuma regra de negócio foi reescrita aqui: o que
 * muda é só a forma de buscar os dados (em lote em vez de um por vez).
 *
 * @param {string[]} pacienteIds — lista de IDs de paciente (ordem irrelevante;
 *   duplicados e valores falsy são ignorados).
 * @returns {Promise<{ok: true, resultados: Map<string, object>} | {ok: false, erro}>}
 *   Em caso de sucesso, `resultados` é um `Map` cuja chave é o `pacienteId` e
 *   cujo valor é EXATAMENTE o mesmo objeto que `validarConfiguracaoComercial()`
 *   retornaria para aquele paciente sozinho — ou seja, ou
 *   `{ ok: true, status, utilizavel, contrato, config }` ou
 *   `{ ok: false, erro: { codigo: COM003|COM008, ... } }` por paciente.
 *   Uma falha de infraestrutura (COM006) na consulta em lote aborta a chamada
 *   inteira — não retorna um Map parcial.
 */
export async function buscarConfiguracoesComerciais(pacienteIds) {
  const idsUnicos = [...new Set((Array.isArray(pacienteIds) ? pacienteIds : []).filter(Boolean))];
  if (idsUnicos.length === 0) return sucesso({ resultados: new Map() });

  // Consulta 1/2: todos os contratos ativos de todos os pacientes pedidos.
  let contratosAtivos;
  try {
    contratosAtivos = await consultarContratosAtivosEmLote(idsUnicos);
  } catch (e) {
    return erro(CE_ERROR_CODES.COM006, `Falha ao buscar contratos ativos em lote: ${e.message}`);
  }

  const contratosPorPaciente = new Map(); // pacienteId -> [contratos ativos]
  for (const c of contratosAtivos) {
    const lista = contratosPorPaciente.get(c.paciente_id) || [];
    lista.push(c);
    contratosPorPaciente.set(c.paciente_id, lista);
  }

  // Resolve, por paciente, o resultado de "contrato ativo" — reutilizando a
  // MESMA regra da API individual (interpretarContratosAtivos), sem consultar
  // de novo. Só entram na consulta 2 os pacientes com exatamente 1 contrato.
  const resContratoPorPaciente = new Map(); // pacienteId -> resultado de interpretarContratosAtivos
  const contratoIdsParaBuscarConfig = [];
  for (const pacienteId of idsUnicos) {
    const resContrato = interpretarContratosAtivos(contratosPorPaciente.get(pacienteId) || []);
    resContratoPorPaciente.set(pacienteId, resContrato);
    if (resContrato.ok && resContrato.contrato) {
      contratoIdsParaBuscarConfig.push(resContrato.contrato.id);
    }
  }

  // Consulta 2/2: todas as configs ativas dos contratos únicos encontrados.
  let configsAtivas;
  try {
    configsAtivas = await consultarConfigsAtivasEmLote(contratoIdsParaBuscarConfig);
  } catch (e) {
    return erro(CE_ERROR_CODES.COM006, `Falha ao buscar configurações ativas em lote: ${e.message}`);
  }

  const configsPorContrato = new Map(); // contratoId -> [configs ativas]
  for (const cf of configsAtivas) {
    const lista = configsPorContrato.get(cf.contrato_id) || [];
    lista.push(cf);
    configsPorContrato.set(cf.contrato_id, lista);
  }

  // Monta o resultado final por paciente — reutilizando interpretarConfigsAtivas
  // e interpretarStatusFinal (mesmas regras da API individual).
  const resultados = new Map();
  for (const pacienteId of idsUnicos) {
    const resContrato = resContratoPorPaciente.get(pacienteId);

    if (!resContrato.ok) {
      resultados.set(pacienteId, resContrato); // COM003, propagado sem alteração
      continue;
    }
    if (!resContrato.contrato) {
      resultados.set(pacienteId, interpretarStatusFinal(null, null)); // SEM_CONTRATO
      continue;
    }

    const resConfig = interpretarConfigsAtivas(
      configsPorContrato.get(resContrato.contrato.id) || [],
      resContrato.contrato.id,
    );
    if (!resConfig.ok) {
      resultados.set(pacienteId, resConfig); // COM008, propagado sem alteração
      continue;
    }

    resultados.set(pacienteId, interpretarStatusFinal(resContrato.contrato, resConfig.config));
  }

  return sucesso({ resultados });
}

// Reexportadas para uso interno de index.js (evita reimplementar a consulta crua).
export { consultarContratosAtivos, consultarConfigsAtivas };
