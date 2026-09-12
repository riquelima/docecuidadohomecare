/**
 * simulacaoService.js — EPIC-CRM-002 (Consolidação do Fluxo Comercial Oficial)
 *
 * Service do domínio Simulação Comercial — CRUD de cenários, cálculo de
 * pricing (delegado), aprovação e geração automática de Proposta.
 * Única camada autorizada a fazer IO para `estudos_comerciais_simulacoes`.
 *
 * REGRAS:
 * - Pricing NUNCA é calculado aqui — delegado a estudoComercialEngine →
 *   pricingEngine (ADR-D001/D020).
 * - Proposta nasce automaticamente quando um cenário é aprovado (ADR-D027).
 * - Validações delegadas 100% ao simulacaoEngine.
 * - Retorno sempre { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }.
 *
 * Referência: docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Simulações"
 *
 * Dependências:
 *   ✓ simulacaoEngine (validações + transições de status)
 *   ✓ estudoComercialEngine (calcularPrecificacaoEstudo — delegação a pricingEngine)
 *   ✓ pb / pbClient (IO)
 *   ✓ getPbErrorMessage
 *   ✗ pricingEngine direto (nunca — via estudoComercialEngine)
 *   ✗ clienteEngine (nunca)
 *   ✗ leadEngine (nunca)
 *   ✗ workflowEngine (nunca)
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada } from '@/lib/pbClient';
import {
  validarCriacaoSimulacao,
  validarEdicaoSimulacao,
  validarTransicaoStatus,
  validarAprovacao,
  statusInicial,
  STATUS_SIMULACAO,
  SM_ERROR_CODES,
} from '@/lib/simulacaoEngine';
import { calcularPrecificacaoEstudo } from '@/lib/estudoComercialEngine';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

const COL = 'estudos_comerciais_simulacoes';

// ─── Tratamento de erro ───────────────────────────────────────────────────────

async function comTratamentoDeErro(operacao, fn) {
  try {
    return await fn();
  } catch (err) {
    const status = err?.status ?? err?.response?.status ?? null;
    const pbResponse = err?.response ?? err?.data ?? null;
    console.error(`[simulacaoService] Falha em "${operacao}" — status:${status ?? 'n/d'}`, {
      status, pocketbaseResponse: pbResponse, message: err?.message, stack: err?.stack,
    });
    return {
      ok: false,
      erro: {
        codigo: 'SM_IO',
        mensagem: getPbErrorMessage(err, 'Erro ao salvar simulação.'),
        status,
        original: pbResponse ?? err?.message ?? String(err),
      },
    };
  }
}

// ─── DAL — leitura ────────────────────────────────────────────────────────────

/** Lista simulações de um Estudo Comercial. */
export async function listarPorEstudo(estudoComercialId, opcoes = {}) {
  return listaLimitada(COL, 100, {
    filter: 'estudo_comercial_id = {:ecId}',
    params: { ecId: estudoComercialId },
    sort: 'indice',
    $autoCancel: false,
    ...opcoes,
  });
}

/** Busca simulação por ID. */
export async function buscarPorId(id) {
  return pb.collection(COL).getOne(id, { $autoCancel: false });
}

// ─── Criação ──────────────────────────────────────────────────────────────────

/**
 * Cria um novo cenário de simulação para um Estudo Comercial.
 *
 * @param {{ estudo_comercial_id, titulo, tipo_atendimento, tipo_precificacao?,
 *           valor_plantao, periodicidade?, dias_selecionados?, quantidade_personalizada?,
 *           data_inicio_periodo?, data_fim_periodo?, observacoes? }} dados
 * @param {string} operadorId
 * @param {{ parcial?: boolean }} [opcoes] BUGFIX-025: `parcial: true` permite criar um
 *        cenário sem `valor_plantao` (ex.: "Novo cenário em branco" — nasce sem pricing,
 *        para o operador definir depois). Repassado para `validarCriacaoSimulacao`, que já
 *        suportava esse modo (SM004 é ignorado quando `parcial`); os demais campos
 *        obrigatórios (SM001/SM002/SM003) continuam exigidos normalmente.
 */
export async function criarSimulacao(dados = {}, operadorId, opcoes = {}) {
  const validacao = validarCriacaoSimulacao(dados, opcoes);
  if (!validacao.ok) return validacao;

  return comTratamentoDeErro('criarSimulacao', async () => {
    // Determinar próximo índice
    const existentes = await listarPorEstudo(dados.estudo_comercial_id);
    const proximoIndice = existentes.length > 0
      ? Math.max(...existentes.map(s => s.indice || 0)) + 1
      : 0;

    const payload = {
      estudo_comercial_id: dados.estudo_comercial_id,
      indice: proximoIndice,
      titulo: dados.titulo,
      tipo_atendimento: dados.tipo_atendimento,
      // TASK-HML-005 (correção): `tipo_precificacao` é um select fechado com
      // os 7 códigos do pricingEngine (ADR-D002) — `tipo_atendimento` é o
      // vocabulário OPERACIONAL do Lead/Escala (texto livre, TASK-OPS-001A).
      // São vocabulários deliberadamente independentes (ADR-D018); nunca usar
      // um como fallback do outro em um campo `select` — PocketBase rejeita
      // (400 "Invalid value") qualquer valor de `tipo_atendimento` que não
      // seja também um dos 7 códigos de precificação. Fica em branco até o
      // operador escolher explicitamente o tipo de precificação comercial.
      tipo_precificacao: dados.tipo_precificacao || null,
      // BUGFIX-025: em modo `parcial` (cenário nasce sem pricing) `valor_plantao` pode
      // vir undefined/''/null — `Number(undefined)` produziria NaN, que o PocketBase
      // rejeitaria num campo numérico. Preserva null nesse caso; fora do modo parcial o
      // valor já foi validado como > 0 por `validarCriacaoSimulacao` (SM004).
      valor_plantao: dados.valor_plantao != null && dados.valor_plantao !== ''
        ? Number(dados.valor_plantao)
        : null,
      periodicidade: dados.periodicidade || 'mensal',
      dias_selecionados: dados.dias_selecionados || null,
      quantidade_personalizada: dados.quantidade_personalizada || null,
      data_inicio_periodo: dados.data_inicio_periodo || null,
      data_fim_periodo: dados.data_fim_periodo || null,
      resultado_pricing: null,
      memoria_calculo: null,
      status: statusInicial(),
      observacoes: dados.observacoes || '',
      criado_por: operadorId || '',
    };

    const registro = await pb.collection(COL).create(payload, { $autoCancel: false });
    return { ok: true, dados: registro };
  });
}

// ─── Calcular pricing de um cenário ───────────────────────────────────────────

/**
 * Calcula o pricing de um cenário (delega a estudoComercialEngine → pricingEngine).
 * Persiste o resultado na simulação e muda o status para 'calculado'.
 *
 * @param {string} simulacaoId
 */
export async function calcularPricing(simulacaoId) {
  return comTratamentoDeErro('calcularPricing', async () => {
    const simulacao = await buscarPorId(simulacaoId);

    // Validar que pode ser editada (não aprovada/descartada)
    const podeEditar = validarEdicaoSimulacao(simulacao);
    if (!podeEditar.ok) return podeEditar;

    // Montar entrada para o pricingEngine
    // BUG-011 (TASK-HML-006): pricingEngine (validator.js/index.js) espera as
    // chaves em camelCase (tipoAtendimento, valorPlantao, dataInicio, dataFim,
    // diasSelecionados, quantidadePersonalizada) — este objeto estava montado
    // em snake_case, então validarEntrada() sempre recebia valorPlantao/
    // tipoAtendimento undefined, independente do que estivesse salvo na
    // Simulação. Nunca tinha sido percebido porque este step só passou a ser
    // realmente executado depois da correção do TASK-HML-006 (antes a
    // condição que levava a este cálculo nunca era verdadeira).
    const entradaPricing = {
      tipoAtendimento: simulacao.tipo_precificacao || simulacao.tipo_atendimento,
      valorPlantao: simulacao.valor_plantao,
      periodicidade: simulacao.periodicidade,
      diasSelecionados: simulacao.dias_selecionados,
      quantidadePersonalizada: simulacao.quantidade_personalizada,
      dataInicio: simulacao.data_inicio_periodo,
      dataFim: simulacao.data_fim_periodo,
    };

    // Delegação ao pricingEngine via estudoComercialEngine
    const resultado = calcularPrecificacaoEstudo(entradaPricing);
    if (!resultado.ok) return resultado;

    // Persistir resultado + mudar status
    const registro = await pb.collection(COL).update(simulacaoId, {
      resultado_pricing: resultado.dados,
      memoria_calculo: resultado.dados.memoria_calculo || null,
      status: STATUS_SIMULACAO.CALCULADO,
    }, { $autoCancel: false });

    return { ok: true, dados: registro };
  });
}

// ─── Aprovação ────────────────────────────────────────────────────────────────

/**
 * Aprova um cenário — pré-condição para gerar Proposta automaticamente.
 * Não gera a Proposta aqui — isso é responsabilidade do estudoComercialService
 * (que orquestra EC + Simulação + Proposta como unidade).
 *
 * @param {string} simulacaoId
 * @param {string} operadorId
 */
export async function aprovarCenario(simulacaoId, operadorId) {
  return comTratamentoDeErro('aprovarCenario', async () => {
    const simulacao = await buscarPorId(simulacaoId);

    const validacao = validarAprovacao(simulacao);
    if (!validacao.ok) return validacao;

    const registro = await pb.collection(COL).update(simulacaoId, {
      status: STATUS_SIMULACAO.APROVADO,
      aprovado_por: operadorId || '',
      aprovado_em: new Date().toISOString(),
    }, { $autoCancel: false });

    return { ok: true, dados: registro };
  });
}

// ─── Descartar ────────────────────────────────────────────────────────────────

/**
 * Descarta um cenário (terminal — não pode mais ser editado/aprovado).
 *
 * @param {string} simulacaoId
 */
export async function descartarCenario(simulacaoId) {
  return comTratamentoDeErro('descartarCenario', async () => {
    const simulacao = await buscarPorId(simulacaoId);

    const transicao = validarTransicaoStatus(simulacao.status, STATUS_SIMULACAO.DESCARTADO);
    if (!transicao.ok) return transicao;

    const registro = await pb.collection(COL).update(simulacaoId, {
      status: STATUS_SIMULACAO.DESCARTADO,
    }, { $autoCancel: false });

    return { ok: true, dados: registro };
  });
}

// ─── Atualização ──────────────────────────────────────────────────────────────

/**
 * Atualiza campos de um cenário existente (apenas rascunho/calculado).
 *
 * @param {string} simulacaoId
 * @param {object} patch
 */
export async function atualizarSimulacao(simulacaoId, patch = {}) {
  return comTratamentoDeErro('atualizarSimulacao', async () => {
    const simulacao = await buscarPorId(simulacaoId);

    const podeEditar = validarEdicaoSimulacao(simulacao);
    if (!podeEditar.ok) return podeEditar;

    // Se dados de pricing mudaram, volta para rascunho
    const camposPricing = ['tipo_atendimento', 'tipo_precificacao', 'valor_plantao', 'periodicidade', 'dias_selecionados', 'quantidade_personalizada'];
    const alterouPricing = camposPricing.some(c => c in patch);
    const statusFinal = alterouPricing && simulacao.status === STATUS_SIMULACAO.CALCULADO
      ? STATUS_SIMULACAO.RASCUNHO
      : simulacao.status;

    const registro = await pb.collection(COL).update(simulacaoId, {
      ...patch,
      status: statusFinal,
      // Limpar resultado se voltou para rascunho
      ...(statusFinal === STATUS_SIMULACAO.RASCUNHO && simulacao.status !== STATUS_SIMULACAO.RASCUNHO
        ? { resultado_pricing: null, memoria_calculo: null }
        : {}),
    }, { $autoCancel: false });

    return { ok: true, dados: registro };
  });
}

// ─── Exports ──────────────────────────────────────────────────────────────────

export { STATUS_SIMULACAO, SM_ERROR_CODES };
