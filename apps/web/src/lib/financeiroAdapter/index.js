/**
 * financeiroAdapter — TASK-FIN-004.
 *
 * Camada de adaptação entre o domínio Comercial (comercialEngine) e os
 * consumidores da plataforma (Dashboard, Workflow, Escalas, Atendimento,
 * Financeiro, futuros). Decisão arquitetural registrada no relatório da
 * tarefa (ver CHANGELOG_INTERNO.md — TASK-FIN-004): módulo independente, não
 * dentro de comercialEngine nem de financialEngine.
 *
 * Responsabilidade única: dado um paciente (id + opcionalmente seus campos
 * legados de `pacientes`), decidir se a configuração comercial (contrato +
 * config_faturamento) está utilizável e entregar ao consumidor um único
 * objeto pronto para uso — escondendo:
 *   - a existência de `contratos`/`config_faturamento`;
 *   - a decisão de fallback para os campos legados de `pacientes`;
 *   - as validações de consistência do comercialEngine (COM003/COM008/status).
 *
 * NÃO calcula nada — não é o financialEngine. Não faz `valor / diasMes`, não
 * monta atendimentos, não decide plantão/turno. Apenas resolve DE ONDE vem o
 * dado (comercial vigente ou legado) e o entrega no formato comum abaixo. O
 * consumidor continua responsável pela fórmula (como já faz hoje em
 * AtendimentoFormModal.jsx, escalaShared.js, financialEngine).
 *
 * Não conhece React, Workflow, Dashboard, Escalas, Document Engine nem regras
 * de cálculo.
 *
 * Reutiliza integralmente, sem duplicar nenhuma regra:
 *   - `validarConfiguracaoComercial()`      — leitura individual (TASK-FIN-001)
 *   - `buscarConfiguracoesComerciais()`     — leitura em lote (TASK-FIN-003)
 *   - `STATUS_CONFIG_COMERCIAL`             — enum de status (comercialEngine/errorCodes.js)
 *   - `TIPO_COBRANCA_PARA_FATURAMENTO`      — mapeamento oficial DEC-007/DOC-005
 *     (comercialEngine/mapeamentoLegado.js), usado aqui na direção inversa
 *     (base_calculo+ciclo → tipo_cobranca legado) e para localizar o campo de
 *     valor legado correspondente — sem reescrever a tabela.
 *
 * Formato de saída (mesmo shape em todas as funções deste módulo):
 *   {
 *     origem:       'comercial' | 'legado',
 *     fallback:      boolean,     // true quando o consumidor deve usar dado legado
 *     status:        string,      // STATUS_CONFIG_COMERCIAL.* ou um motivo de fallback do adapter (ver MOTIVOS_FALLBACK_ADAPTER)
 *     erro:          object|null, // detalhe do comercialEngine quando o motivo é inconsistência (COM003/COM008)
 *     tipo_cobranca: string|null, // mensal|quinzenal|semanal|diario|por_plantao|por_hora|... — sempre que identificável
 *     base_calculo:  string|null, // só quando origem === 'comercial'
 *     ciclo:         string|null, // só quando origem === 'comercial'
 *     valor:         number|null, // valor contratado bruto (comercial: config.valor_fixo; legado: campo legado
 *                                 // correspondente ao tipo_cobranca, quando existir uma correspondência 1:1
 *                                 // sem perda — TD-006). NUNCA é um valor já calculado (sem /diasMes, sem regra
 *                                 // de plantão) — isso continua sendo responsabilidade do consumidor.
 *     contrato:      object|null,
 *     config:         object|null,
 *   }
 */

import {
  validarConfiguracaoComercial,
  buscarConfiguracoesComerciais,
  STATUS_CONFIG_COMERCIAL,
  TIPO_COBRANCA_PARA_FATURAMENTO,
} from '@/lib/comercialEngine';

const ORIGEM = { COMERCIAL: 'comercial', LEGADO: 'legado' };

// Motivos de fallback que não existem no enum do comercialEngine (são deste
// adapter, não da leitura do domínio Comercial em si).
export const MOTIVOS_FALLBACK_ADAPTER = {
  ENGINE_INDISPONIVEL: 'ENGINE_INDISPONIVEL', // falha técnica ao consultar o comercialEngine
  INCONSISTENCIA_COMERCIAL: 'INCONSISTENCIA_COMERCIAL', // COM003/COM008 — ver `erro` para o código exato
  BASE_CALCULO_SEM_REPRESENTACAO_LEGADO: 'BASE_CALCULO_SEM_REPRESENTACAO_LEGADO', // TD-006
};

// Índice inverso de TIPO_COBRANCA_PARA_FATURAMENTO (base_calculo+ciclo → tipo_cobranca),
// construído uma única vez a partir da MESMA tabela oficial DEC-007/DOC-005 — não
// redefine a regra, só a lê de trás para frente.
const TIPO_COBRANCA_POR_BASE_CICLO = new Map(
  Object.entries(TIPO_COBRANCA_PARA_FATURAMENTO).map(
    ([tipoCobranca, regra]) => [`${regra.base_calculo}:${regra.ciclo}`, tipoCobranca],
  ),
);

function tipoCobrancaDoConfig(config) {
  return TIPO_COBRANCA_POR_BASE_CICLO.get(`${config.base_calculo}:${config.ciclo}`) || null;
}

/** Monta o resultado quando a origem é o dado legado de `pacientes` — por
 *  status reportado pelo comercialEngine, por inconsistência, por falha
 *  técnica, ou por TD-006 (base_calculo sem representação legada). Nunca
 *  calcula: quando existe correspondência 1:1 sem perda (TIPO_COBRANCA_PARA_FATURAMENTO),
 *  repassa o campo legado bruto; caso contrário, `valor` fica `null` e o
 *  consumidor lê os campos específicos do paciente (ex.: valor_plantao_diurno/
 *  noturno, valor_hora — TD-006, mesmo tratamento já usado em AtendimentoFormModal.jsx).
 *
 *  GAP-CONTRATO-001 (2026-09-08): `contrato`/`config` deixaram de ser sempre
 *  `null` aqui. O fallback legado responde à pergunta "DE ONDE VEM O VALOR" —
 *  nunca respondeu, e não deveria responder, "QUAL É O CONTRATO". Quando o
 *  chamador já sabe que existe um contrato vigente e utilizável (caso TD-006:
 *  `utilizavel: true`, só o VALOR é que não cabe em `config_faturamento`), ele
 *  o repassa em `contratual` e o vínculo é preservado. Nos demais motivos de
 *  fallback nada é repassado, porque ali o contrato de fato não existe
 *  (SEM_CONTRATO), não está utilizável (CONTRATO_SEM_CONFIG/CONFIG_VENCIDA) ou
 *  é ambíguo (COM003/COM008 — dois contratos ativos, escolher um seria
 *  arbitrar). `fallback: true` e `valor: null` continuam intactos: nenhum
 *  consumidor de VALOR muda de comportamento.
 */
function resolverLegado(pacienteLegado, status, erro = null, contratual = null) {
  const tipoCobranca = pacienteLegado?.tipo_cobranca || pacienteLegado?.forma_cobranca || null;
  const regra = tipoCobranca ? TIPO_COBRANCA_PARA_FATURAMENTO[tipoCobranca] : null;
  const valor = regra ? (pacienteLegado?.[regra.campoValor] ?? null) : null;

  return {
    origem: ORIGEM.LEGADO,
    fallback: true,
    status,
    erro,
    tipo_cobranca: tipoCobranca,
    base_calculo: null,
    ciclo: null,
    valor,
    contrato: contratual?.contrato || null,
    config: contratual?.config || null,
  };
}

/** Monta o resultado quando a configuração comercial está utilizável
 *  (`status === OK`) e a base_calculo tem correspondência confiável com um
 *  tipo_cobranca legado (TD-006 — por_plantao/por_hora/por_pacote_fechado
 *  nunca chegam aqui, ver `resolverParaPaciente`). */
function resolverComercial(contrato, config) {
  return {
    origem: ORIGEM.COMERCIAL,
    fallback: false,
    status: STATUS_CONFIG_COMERCIAL.OK,
    erro: null,
    tipo_cobranca: tipoCobrancaDoConfig(config),
    base_calculo: config.base_calculo,
    ciclo: config.ciclo,
    valor: config.valor_fixo,
    contrato,
    config,
  };
}

// TD-006: bases de cálculo que config_faturamento não consegue representar
// integralmente — mesmo critério já aplicado em AtendimentoFormModal.jsx.
const BASES_SEM_REPRESENTACAO_LEGADO = new Set(['por_plantao', 'por_hora', 'por_pacote_fechado']);

/**
 * Decide, a partir de um resultado JÁ OBTIDO de `validarConfiguracaoComercial`/
 * `buscarConfiguracoesComerciais` (sem nova consulta), qual objeto entregar ao
 * consumidor. Única função de decisão do adapter — usada tanto pela função
 * individual quanto pela em lote, para não duplicar a lógica entre as duas.
 */
function resolverParaPaciente(resultadoComercial, pacienteLegado) {
  if (!resultadoComercial.ok) {
    // COM003 (contrato duplicado) ou COM008 (config duplicada) — inconsistência
    // que nem o comercialEngine nem este adapter corrigem automaticamente.
    return resolverLegado(pacienteLegado, MOTIVOS_FALLBACK_ADAPTER.INCONSISTENCIA_COMERCIAL, resultadoComercial.erro);
  }
  if (!resultadoComercial.utilizavel) {
    // SEM_CONTRATO | CONTRATO_SEM_CONFIG | CONFIG_VENCIDA — status já vem do comercialEngine.
    return resolverLegado(pacienteLegado, resultadoComercial.status);
  }
  if (BASES_SEM_REPRESENTACAO_LEGADO.has(resultadoComercial.config.base_calculo)) {
    // TD-006 — utilizavel:true, mas config_faturamento não representa este tipo
    // de cobrança sem perda (um único valor_fixo não cobre diurno/noturno
    // separados nem valor por hora/pacote). Mantém o legado, como já decidido
    // e implementado em AtendimentoFormModal.jsx (TASK-FIN-002).
    //
    // GAP-CONTRATO-001: o VALOR continua vindo do legado, mas o CONTRATO
    // vigente e a config existem e estão utilizáveis (`utilizavel: true` é
    // pré-condição para chegar aqui) — repassá-los é o que permite ao
    // Recebimento nascer com `contrato_id` e `data_vencimento`. Antes desta
    // correção, escolher `por_plantao` custava silenciosamente o vínculo
    // contratual do faturamento inteiro (GL-002-R1 resolveu o problema apenas
    // para as modalidades de valor fixo, que nunca passam por aqui).
    return resolverLegado(
      pacienteLegado,
      MOTIVOS_FALLBACK_ADAPTER.BASE_CALCULO_SEM_REPRESENTACAO_LEGADO,
      null,
      { contrato: resultadoComercial.contrato, config: resultadoComercial.config },
    );
  }
  return resolverComercial(resultadoComercial.contrato, resultadoComercial.config);
}

/**
 * Resolve a configuração financeira de UM paciente.
 *
 * @param {string} pacienteId
 * @param {object|null} pacienteLegado — objeto `paciente` (ou subconjunto dele)
 *   com os campos legados de cobrança, usado apenas quando o resultado cai em
 *   fallback. Opcional — se omitido, o fallback ainda é sinalizado
 *   corretamente (`fallback:true`), só que sem `tipo_cobranca`/`valor` legados.
 * @returns {Promise<object>} ver formato de saída no cabeçalho do arquivo.
 */
export async function resolverConfiguracaoFinanceira(pacienteId, pacienteLegado = null) {
  if (!pacienteId) {
    return resolverLegado(pacienteLegado, MOTIVOS_FALLBACK_ADAPTER.ENGINE_INDISPONIVEL, {
      codigo: 'COM007', mensagem: 'pacienteId é obrigatório.',
    });
  }

  let resultado;
  try {
    resultado = await validarConfiguracaoComercial(pacienteId);
  } catch (e) {
    return resolverLegado(pacienteLegado, MOTIVOS_FALLBACK_ADAPTER.ENGINE_INDISPONIVEL, { mensagem: e.message });
  }

  return resolverParaPaciente(resultado, pacienteLegado);
}

/**
 * Resolve a configuração financeira de VÁRIOS pacientes em lote — mesma
 * decisão de `resolverConfiguracaoFinanceira`, mas reutilizando
 * `buscarConfiguracoesComerciais` (2 consultas totais, TASK-FIN-003) em vez de
 * chamar a versão individual N vezes.
 *
 * @param {Array<{id: string, [campoLegado]: any}>} pacientesLegado — lista de
 *   pacientes (precisam ao menos do campo `id`; os demais campos legados são
 *   usados só em caso de fallback).
 * @returns {Promise<Map<string, object>>} indexado por pacienteId — mesmo
 *   formato de saída por entrada que a função individual.
 */
export async function resolverConfiguracoesFinanceiras(pacientesLegado = []) {
  const porId = new Map((Array.isArray(pacientesLegado) ? pacientesLegado : []).filter(p => p?.id).map(p => [p.id, p]));
  const ids = [...porId.keys()];
  if (ids.length === 0) return new Map();

  let resultadoLote;
  try {
    resultadoLote = await buscarConfiguracoesComerciais(ids);
  } catch (e) {
    resultadoLote = { ok: false, erro: { mensagem: e.message } };
  }

  const resultados = new Map();
  for (const id of ids) {
    const pacienteLegado = porId.get(id);

    if (!resultadoLote.ok) {
      resultados.set(id, resolverLegado(pacienteLegado, MOTIVOS_FALLBACK_ADAPTER.ENGINE_INDISPONIVEL, resultadoLote.erro));
      continue;
    }

    const resultadoDoPaciente = resultadoLote.resultados.get(id);
    if (!resultadoDoPaciente) {
      // Não deveria ocorrer (buscarConfiguracoesComerciais sempre preenche uma
      // entrada por id solicitado) — tratado defensivamente como indisponível.
      resultados.set(id, resolverLegado(pacienteLegado, MOTIVOS_FALLBACK_ADAPTER.ENGINE_INDISPONIVEL));
      continue;
    }

    resultados.set(id, resolverParaPaciente(resultadoDoPaciente, pacienteLegado));
  }

  return resultados;
}

/**
 * TASK-FIN-005 — adapta um objeto `paciente` já carregado (formato legado)
 * para refletir o resultado JÁ RESOLVIDO deste adapter, sem recalcular nada.
 *
 * Existe para consumidores que hoje passam um `paciente`-shaped object para
 * fórmulas síncronas que não conhecem o domínio Comercial (ex.:
 * `escalaShared.faturamentoDiarioPaciente`/`valorMedioDiarioPaciente`, e o
 * mesmo padrão usado em `AtendimentoFormModal.jsx` — TASK-FIN-002). Em vez de
 * cada consumidor reimplementar "para qual campo legado o valor comercial
 * corresponde", esta função centraliza essa tradução, reutilizando o mesmo
 * `campoValor` de `TIPO_COBRANCA_PARA_FATURAMENTO` (DEC-007/DOC-005) já usado
 * acima — não é uma regra nova.
 *
 * Quando `resolvido.origem !== 'comercial'` (fallback, por qualquer motivo),
 * devolve `pacienteBase` sem alteração — os campos legados originais já são a
 * fonte correta e não devem ser tocados.
 *
 * @param {object} pacienteBase
 * @param {object} resolvido — retorno de `resolverConfiguracaoFinanceira`/
 *   `resolverConfiguracoesFinanceiras` para este mesmo paciente.
 * @returns {object} novo objeto (paciente original não é mutado).
 */
export function sobrescreverCamposLegados(pacienteBase, resolvido) {
  if (!resolvido || resolvido.origem !== ORIGEM.COMERCIAL) return pacienteBase;

  const regra = resolvido.tipo_cobranca ? TIPO_COBRANCA_PARA_FATURAMENTO[resolvido.tipo_cobranca] : null;
  if (!regra) return pacienteBase; // sem campo legado 1:1 — não deveria ocorrer (TD-006 já barra origem='comercial' nesses casos)

  return { ...pacienteBase, tipo_cobranca: resolvido.tipo_cobranca, [regra.campoValor]: resolvido.valor };
}

export const financeiroAdapter = {
  resolverConfiguracaoFinanceira,
  resolverConfiguracoesFinanceiras,
  sobrescreverCamposLegados,
  MOTIVOS_FALLBACK_ADAPTER,
};
export default financeiroAdapter;
