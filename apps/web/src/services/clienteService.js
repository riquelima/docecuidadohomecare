/**
 * clienteService.js — EPIC-CRM-002 (Consolidação do Fluxo Comercial Oficial)
 *
 * Service do domínio Cliente — CRUD + qualificação a partir do Lead.
 * Única camada autorizada a fazer IO (PocketBase) para a entidade Cliente.
 *
 * REGRAS:
 * - Cliente nasce EXCLUSIVAMENTE no workflow CONVERSAO_PROPOSTA (via
 *   `criarClienteDeConversao`). Nenhuma tela cria Cliente diretamente.
 * - Validações delegadas 100% ao clienteEngine (zero lógica de negócio aqui).
 * - Retorno sempre { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }.
 *
 * Referência: docs/crm/anexos/DOMAIN_MODEL_CRM.md §"Cliente"
 *
 * Dependências:
 *   ✓ clienteEngine (validações puras)
 *   ✓ timelineService (registrar evento de criação)
 *   ✓ pb / pbClient (IO)
 *   ✗ pricingEngine (nunca)
 *   ✗ leadEngine (nunca — Lead é outro domínio)
 *   ✗ workflowEngine (nunca — quem chama este Service é o workflow, não o inverso)
 */

import pb from '@/lib/pocketbaseClient';
import { paginado, listaLimitada, primeiro } from '@/lib/pbClient';
import {
  validarCriacaoCliente,
  validarAtualizacaoCliente,
  montarClienteDeLeadData,
  CL_ERROR_CODES,
  STATUS_CLIENTE,
} from '@/lib/clienteEngine';
import { getPbErrorMessage } from '@/lib/pbErrorMessage';

const COL = 'clientes';

// ─── Tratamento de erro (mesmo padrão de leadService/estudoComercialService) ──

async function comTratamentoDeErro(operacao, fn) {
  try {
    return await fn();
  } catch (err) {
    const status = err?.status ?? err?.response?.status ?? null;
    const pbResponse = err?.response ?? err?.data ?? null;
    console.error(`[clienteService] Falha em "${operacao}" — status:${status ?? 'n/d'}`, {
      status, pocketbaseResponse: pbResponse, message: err?.message, stack: err?.stack,
    });
    return {
      ok: false,
      erro: {
        codigo: 'CL_IO',
        mensagem: getPbErrorMessage(err, 'Erro ao salvar Cliente.'),
        status,
        original: pbResponse ?? err?.message ?? String(err),
      },
    };
  }
}

// ─── DAL — leitura ────────────────────────────────────────────────────────────

/** Lista clientes (filtráveis por status, nome, etc.). */
export async function listar(opcoes = {}) {
  return listaLimitada(COL, 1000, { sort: 'nome', $autoCancel: false, ...opcoes });
}

/** Busca cliente por ID. */
export async function buscarPorId(id, opcoes = {}) {
  return pb.collection(COL).getOne(id, { $autoCancel: false, ...opcoes });
}

/** Busca cliente pelo lead_id de origem. */
export async function buscarPorLeadId(leadId) {
  return primeiro(COL, {
    filter: 'lead_id = {:leadId}',
    params: { leadId },
    $autoCancel: false,
  });
}

/** Lista paginada (admin). */
export async function listarPaginado(page = 1, perPage = 20, opcoes = {}) {
  return paginado(COL, page, perPage, { sort: 'nome', $autoCancel: false, ...opcoes });
}

// ─── Geração de código ────────────────────────────────────────────────────────

/**
 * Gera código do Cliente: CL-NNNNNN (ADR-D030, sequencial global).
 */
async function gerarCodigoCliente() {
  try {
    const existentes = await listaLimitada(COL, 1, {
      filter: 'codigo != ""',
      sort: '-codigo', $autoCancel: false,
    });
    if (existentes.length > 0) {
      const ultimo = existentes[0].codigo;
      const seq = parseInt(ultimo.replace('CL-', ''), 10) || 0;
      return `CL-${String(seq + 1).padStart(6, '0')}`;
    }
  } catch { /* fallback */ }
  return 'CL-000001';
}

// ESTRATÉGIA DE CONCORRÊNCIA (Campanha de Robustez v1.1, Fase 2 — mesmo
// racional já documentado em cenarioService.js, Refinamento 5/DEC-005): o
// código é lido-e-incrementado (maior existente + 1) e a UNICIDADE REAL é
// garantida pelo índice único do banco em `clientes.codigo` — nunca pela
// leitura, que é só uma estimativa. Reproduzido ao vivo nesta campanha: duas
// Ativações de Contrato concorrentes (2 abas clicando "Ativar" quase ao
// mesmo tempo) geravam o MESMO próximo código e o 2º INSERT violava o
// índice único, retornando um "Value must be unique" cru que
// `criarClienteDeAtivacaoWF` (workflowExecutor.js) reportava de forma
// enganosa como "dado obrigatório do Cliente ausente" — a causa real nunca
// foi dado ausente, foi colisão de sequência sob concorrência. Corrigido com
// o mesmo padrão de retry-com-regeneração já usado em `cenarioService.js`.
const MAX_TENTATIVAS_CODIGO_CLIENTE = 5;

async function criarRegistroClienteComRetry(payload) {
  let codigo = payload.codigo || await gerarCodigoCliente();
  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS_CODIGO_CLIENTE; tentativa += 1) {
    try {
      return await pb.collection(COL).create({ ...payload, codigo }, { $autoCancel: false });
    } catch (e) {
      const colidiuNoCodigo = Boolean(e?.response?.data?.codigo || e?.data?.data?.codigo);
      if (!colidiuNoCodigo || tentativa === MAX_TENTATIVAS_CODIGO_CLIENTE) throw e;
      console.warn(`[clienteService] Colisão de código "${codigo}" (tentativa ${tentativa}/${MAX_TENTATIVAS_CODIGO_CLIENTE}) — regenerando.`, e?.message);
      codigo = await gerarCodigoCliente();
    }
  }
}

// ─── Criação ──────────────────────────────────────────────────────────────────

/**
 * Cria um Cliente a partir de dados do Lead — chamada pelo workflow
 * CONVERSAO_PROPOSTA no momento do aceite.
 *
 * @param {{ id, nome, telefone, whatsapp, email, cidade, estado, bairro }} leadData
 * @param {string} operadorId
 */
export async function criarClienteDeConversao(leadData, operadorId) {
  const payload = montarClienteDeLeadData(leadData, operadorId);

  const validacao = validarCriacaoCliente(payload, { exigirLeadId: true });
  if (!validacao.ok) return validacao;

  return comTratamentoDeErro('criarClienteDeConversao', async () => {
    const registro = await criarRegistroClienteComRetry(payload);
    return { ok: true, dados: registro };
  });
}

/**
 * Cria um Cliente manualmente (ex: Cliente existente que retorna sem Lead).
 * Usado quando um Cliente já conhecido abre nova oportunidade diretamente.
 *
 * @param {object} dados — campos do cliente
 * @param {string} operadorId
 */
export async function criarCliente(dados = {}, operadorId) {
  const validacao = validarCriacaoCliente(dados, { exigirLeadId: false });
  if (!validacao.ok) return validacao;

  return comTratamentoDeErro('criarCliente', async () => {
    // Nota: a chamada original tinha `codigo: dados.codigo || gerarCodigoCliente()`
    // sem `await` no fallback — quando `dados.codigo` não era informado, o
    // campo `codigo` recebia a Promise em si (não a string resolvida),
    // gravando algo como "[object Promise]" no banco. Corrigido junto por
    // estar exatamente nesta função, ao aplicar o retry de concorrência.
    const registro = await criarRegistroClienteComRetry({
      ...dados,
      status: dados.status || STATUS_CLIENTE.ATIVO,
      criado_por: operadorId || '',
    });
    return { ok: true, dados: registro };
  });
}

// ─── Atualização ──────────────────────────────────────────────────────────────

/**
 * Atualiza campos de um Cliente existente.
 *
 * @param {string} id
 * @param {object} patch — campos a atualizar
 * @param {string} operadorId
 */
export async function atualizarCliente(id, patch = {}, operadorId) {
  return comTratamentoDeErro('atualizarCliente', async () => {
    const atual = await buscarPorId(id);
    const validacao = validarAtualizacaoCliente(atual, patch);
    if (!validacao.ok) return validacao;

    const registro = await pb.collection(COL).update(id, patch, { $autoCancel: false });
    return { ok: true, dados: registro };
  });
}

/**
 * Inativa um Cliente (soft delete).
 *
 * @param {string} id
 */
export async function inativarCliente(id) {
  return comTratamentoDeErro('inativarCliente', async () => {
    const registro = await pb.collection(COL).update(id, {
      status: STATUS_CLIENTE.INATIVO,
    }, { $autoCancel: false });
    return { ok: true, dados: registro };
  });
}

/**
 * Reativa um Cliente inativo.
 *
 * @param {string} id
 */
export async function reativarCliente(id) {
  return comTratamentoDeErro('reativarCliente', async () => {
    const registro = await pb.collection(COL).update(id, {
      status: STATUS_CLIENTE.ATIVO,
    }, { $autoCancel: false });
    return { ok: true, dados: registro };
  });
}

// ─── Exports nomeados (para consumo externo) ──────────────────────────────────

export { STATUS_CLIENTE, CL_ERROR_CODES };
