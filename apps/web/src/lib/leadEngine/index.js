/**
 * leadEngine/index.js
 * EPIC-CRM-001 + EPIC-CRM-002 — Gestão de Leads e Pipeline Comercial.
 *
 * O CRM de Leads é a porta de entrada oficial da Jornada Comercial. Este
 * Engine NUNCA calcula preço, NUNCA cria Plano Assistencial, NUNCA decide
 * conversão automática — apenas valida identidade, transições de status
 * (máquina de estados rígida) e a regra do Lead congelado.
 *
 * EPIC-CRM-002: máquina de estados reescrita para 8 estados com transições
 * automáticas e regra de congelamento ao atingir 'ganho'.
 * Fonte de verdade: docs/crm/anexos/PIPELINE_COMERCIAL.md v2.0.0
 *                   docs/crm/anexos/DOMAIN_MODEL_CRM.md §6.1
 * (caminho corrigido em 2026-08-16 — Programa de Implementação ADR-CRM-004;
 * apontava para `docs/architecture/`, que não existe neste repositório.)
 *
 * Módulo PURO — zero IO, zero PocketBase, zero React.
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }
 */

import { resultadoSucesso, resultadoErro, LD_ERROR_CODES } from './errorCodes.js';
import { criarEntradaTimeline, adicionarEntradaTimeline } from '../timelineShared/index.js';

// ─── Pipeline — 8 estados oficiais (PIPELINE_COMERCIAL.md v2.0.0) ────────────

export const STATUS_LEAD = Object.freeze({
  NOVO_LEAD: 'novo_lead',
  CONTATO_INICIAL: 'contato_inicial',
  ESTUDO_COMERCIAL: 'estudo_comercial',
  // BUG-020/2026-07-07: "simulacao" removido — nunca teve automação/regra
  // própria (as simulações de precificação de verdade vivem em
  // `estudos_comerciais_simulacoes`, independente do status do Lead). Ver
  // migration 055 (desativa o status no catálogo + migra leads existentes
  // para `estudo_comercial`).
  PROPOSTA_ENVIADA: 'proposta_enviada',
  NEGOCIACAO: 'negociacao',
  GANHO: 'ganho',
  PERDIDO: 'perdido',
  CANCELADO: 'cancelado',
});

// PROGRAMA DE IMPLEMENTAÇÃO ADR-CRM-004 (Fase 5, 2026-08-16): `proposta_rascunho`,
// `contrato_rascunho` e `contrato_vigente` foram removidos deste catálogo.
// Não eram estados do Lead — eram estados emprestados de Proposta/Contrato,
// gravados em `leads.status` por workflows de outros agregados (achado
// original da ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md,
// confirmado e fechado em ADR-CRM-004_ENCERRAMENTO_OFICIAL.md). A origem do
// vazamento foi corrigida em `workflowExecutor.js`/`workflowDefinitions.js`
// (step `avancar_lead_proposta` removido de `GERAR_PROPOSTA_RASCUNHO`;
// `caminhoParaGanho` deixa de conseguir "pisar" nesses estados porque eles
// não existem mais neste grafo). Nenhum código foi deixado morto "por
// compatibilidade" — ver CHANGELOG_INTERNO.md para o registro completo.
// Este catálogo volta a ser, literalmente, os 8 estados que o comentário
// acima desta constante sempre disse que eram ("EPIC-CRM-002: máquina de
// estados reescrita para 8 estados").

// Estados terminais — não aceitam transições de saída (exceto perdido→negociacao)
const TERMINAIS = Object.freeze([STATUS_LEAD.GANHO, STATUS_LEAD.CANCELADO]);

// Tabela de transições permitidas — Pipeline Comercial oficial (8 estados,
// PIPELINE_COMERCIAL.md v2.0.0 §1/§2). Transições automáticas (workflows) e
// manuais (UI) são ambas validadas aqui.
// Princípio: avanço sequencial + saltos permitidos (ex: contato_inicial→estudo_comercial)
// + retorno a perdido/cancelado de qualquer ponto não-terminal.
// `proposta_enviada → ganho` e `negociacao → ganho` são ambos hops diretos
// (§2 do diagrama oficial): entre "proposta enviada" e "ganho" há
// negociação e aceite comercial — nunca `contrato_rascunho`/`contrato_vigente`,
// que são estados do agregado Contrato, não do Lead (DEC-006/ADR-D034: o
// Lead só é levado a 'ganho' quando o Contrato de fato chega a Vigente —
// essa é a CONDIÇÃO operacional que dispara o congelamento via
// `congelarLeadWF`/`caminhoParaGanho`, nunca um ESTADO que o Lead assume).
const TRANSICOES_PERMITIDAS = Object.freeze({
  [STATUS_LEAD.NOVO_LEAD]:        [STATUS_LEAD.CONTATO_INICIAL, STATUS_LEAD.ESTUDO_COMERCIAL, STATUS_LEAD.PERDIDO, STATUS_LEAD.CANCELADO],
  [STATUS_LEAD.CONTATO_INICIAL]:  [STATUS_LEAD.ESTUDO_COMERCIAL, STATUS_LEAD.PERDIDO, STATUS_LEAD.CANCELADO],
  [STATUS_LEAD.ESTUDO_COMERCIAL]: [STATUS_LEAD.PROPOSTA_ENVIADA, STATUS_LEAD.PERDIDO, STATUS_LEAD.CANCELADO],
  [STATUS_LEAD.PROPOSTA_ENVIADA]: [STATUS_LEAD.NEGOCIACAO, STATUS_LEAD.GANHO, STATUS_LEAD.PERDIDO, STATUS_LEAD.CANCELADO],
  [STATUS_LEAD.NEGOCIACAO]:       [STATUS_LEAD.GANHO, STATUS_LEAD.PERDIDO, STATUS_LEAD.CANCELADO],
  [STATUS_LEAD.GANHO]:            [], // Lead congelado — nenhuma transição de saída
  [STATUS_LEAD.PERDIDO]:          [STATUS_LEAD.NEGOCIACAO, STATUS_LEAD.CONTATO_INICIAL], // reabertura permitida
  [STATUS_LEAD.CANCELADO]:        [], // terminal — nenhuma transição de saída
});

// ─── Validações públicas ──────────────────────────────────────────────────────

/**
 * Valida os campos mínimos de identificação de um Lead antes da criação.
 */
export function validarIdentificacaoLead({ nome }) {
  if (!nome || !String(nome).trim()) return resultadoErro(LD_ERROR_CODES.LD001);
  return resultadoSucesso(true);
}

/**
 * Valida uma transição de status do Pipeline. Implementa a máquina de
 * estados rígida definida em PIPELINE_COMERCIAL.md v2.0.0.
 *
 * Regras:
 * - Status novo é obrigatório e diferente do atual
 * - Lead congelado (ganho) não aceita transições
 * - Apenas transições listadas em TRANSICOES_PERMITIDAS são válidas
 *
 * @param {string} statusAtual
 * @param {string} statusNovo
 * @returns {{ ok:true, dados }|{ ok:false, erro }}
 */
export function validarTransicaoStatus(statusAtual, statusNovo) {
  if (!statusNovo) return resultadoErro(LD_ERROR_CODES.LD003);
  if (statusAtual && statusAtual === statusNovo) return resultadoErro(LD_ERROR_CODES.LD002);

  // Lead congelado — ganho não aceita nenhuma transição de saída
  if (statusAtual === STATUS_LEAD.GANHO) {
    return resultadoErro(LD_ERROR_CODES.LD006);
  }

  // Cancelado também é terminal absoluto
  if (statusAtual === STATUS_LEAD.CANCELADO) {
    return resultadoErro(LD_ERROR_CODES.LD006);
  }

  // Verifica se a transição específica é permitida
  const permitidas = TRANSICOES_PERMITIDAS[statusAtual];
  if (permitidas && !permitidas.includes(statusNovo)) {
    return resultadoErro(LD_ERROR_CODES.LD007,
      `Transição "${statusAtual}" → "${statusNovo}" não é permitida no Pipeline.`);
  }

  return resultadoSucesso({ statusAnterior: statusAtual, statusNovo });
}

/**
 * Verifica se um Lead está congelado (somente-leitura).
 * Lead fica congelado ao atingir status 'ganho'.
 *
 * Regra (DOMAIN_MODEL_CRM.md §1.1):
 * - Não aceita novas atividades comerciais
 * - Não aceita novos Estudos Comerciais
 * - Não muda mais de status
 *
 * @param {{ status: string, cliente_id?: string }} lead
 * @returns {{ ok:true, dados: { congelado: boolean } }}
 */
export function verificarLeadCongelado(lead = {}) {
  const congelado = lead.status === STATUS_LEAD.GANHO;
  return resultadoSucesso({ congelado });
}

/**
 * Valida se um Lead pode receber uma nova atividade comercial.
 * Lead congelado (ganho) não aceita.
 *
 * @param {{ status: string }} lead
 */
export function validarPodeReceberAtividade(lead = {}) {
  if (lead.status === STATUS_LEAD.GANHO) {
    return resultadoErro(LD_ERROR_CODES.LD008);
  }
  return resultadoSucesso(true);
}

/**
 * Valida se um Lead pode ser convertido em Estudo Comercial.
 * Regras:
 * - Não pode converter se já tiver estudo_comercial_id (idempotência)
 * - Não pode converter se estiver congelado (ganho)
 *
 * @param {{ estudo_comercial_id?: string, status?: string }} lead
 */
export function validarConversaoParaEstudo(lead) {
  if (lead?.status === STATUS_LEAD.GANHO) {
    return resultadoErro(LD_ERROR_CODES.LD008);
  }
  if (lead?.estudo_comercial_id) return resultadoErro(LD_ERROR_CODES.LD004);
  return resultadoSucesso(true);
}

/**
 * Retorna as transições possíveis a partir de um status.
 *
 * @param {string} statusAtual
 * @returns {string[]}
 */
export function transicoesDisponiveis(statusAtual) {
  return TRANSICOES_PERMITIDAS[statusAtual] || [];
}

/**
 * BUG-COM-015 (Campanha de Robustez v1.1, 2026-07-21): calcula o caminho
 * válido mais curto (dentro de `TRANSICOES_PERMITIDAS`) de `statusAtual` até
 * 'ganho', via busca em largura no próprio grafo de transições — nunca uma
 * tabela paralela mantida à mão, para que jamais possa divergir da máquina
 * de estados oficial.
 *
 * Uso: o Congelamento do Lead (na Ativação do Contrato) precisa levar o
 * Lead a 'ganho', mas nenhuma etapa anterior do pipeline avança
 * `leads.status` além de 'estudo_comercial'/'proposta_rascunho' — uma
 * chamada direta a `mudarStatus(id, 'ganho')` era rejeitada pela máquina de
 * estados sempre que o Lead não estava em 'negociacao'/'contrato_vigente'.
 * Esta função devolve os hops intermediários necessários para que o
 * Congelamento avance o Lead respeitando (nunca contornando) a máquina de
 * estados.
 *
 * @param {string} statusAtual
 * @returns {string[]|null} sequência de status a percorrer (na ordem, o
 *   último sempre 'ganho'), array vazio se já está em 'ganho', ou `null` se
 *   não há caminho (estado terminal como 'cancelado', ou 'perdido' que só
 *   reabre para negociação/contato — nunca é forçado até 'ganho').
 */
export function caminhoParaGanho(statusAtual) {
  if (statusAtual === STATUS_LEAD.GANHO) return [];

  // PERDIDO/CANCELADO nunca são forçados automaticamente até 'ganho', mesmo
  // que o grafo tecnicamente permita reabrir PERDIDO→negociação→ganho — essa
  // reabertura é uma decisão humana deliberada (UI), nunca um efeito
  // colateral silencioso do Congelamento na Ativação do Contrato.
  if (statusAtual === STATUS_LEAD.PERDIDO || statusAtual === STATUS_LEAD.CANCELADO) {
    return null;
  }

  const fila = [[statusAtual]];
  const visitados = new Set([statusAtual]);

  while (fila.length) {
    const caminho = fila.shift();
    const ultimo = caminho[caminho.length - 1];
    const vizinhos = TRANSICOES_PERMITIDAS[ultimo] || [];
    for (const proximo of vizinhos) {
      if (visitados.has(proximo)) continue;
      const novoCaminho = [...caminho, proximo];
      if (proximo === STATUS_LEAD.GANHO) return novoCaminho.slice(1);
      visitados.add(proximo);
      fila.push(novoCaminho);
    }
  }
  return null; // nenhum caminho — estado terminal ou desconhecido
}

/**
 * Determina qual transição automática deve ocorrer com base em uma ação
 * de negócio. Retorna o status-alvo ou null (nenhuma transição automática).
 *
 * Transições automáticas (PIPELINE_COMERCIAL.md §3):
 * - 1ª atividade registrada → contato_inicial
 * - Estudo Comercial criado → estudo_comercial
 * - Simulação aprovada / Proposta gerada → proposta_enviada
 * - Proposta aceita (workflow) → ganho
 *
 * @param {string} statusAtual
 * @param {'atividade_registrada'|'estudo_criado'|'proposta_gerada'|'proposta_aceita'} acao
 * @returns {string|null}
 */
export function determinarTransicaoAutomatica(statusAtual, acao) {
  switch (acao) {
    case 'atividade_registrada':
      if (statusAtual === STATUS_LEAD.NOVO_LEAD) return STATUS_LEAD.CONTATO_INICIAL;
      return null;

    case 'estudo_criado':
      if (statusAtual === STATUS_LEAD.NOVO_LEAD || statusAtual === STATUS_LEAD.CONTATO_INICIAL) {
        return STATUS_LEAD.ESTUDO_COMERCIAL;
      }
      return null;

    case 'proposta_gerada':
      if (statusAtual === STATUS_LEAD.ESTUDO_COMERCIAL) return STATUS_LEAD.PROPOSTA_ENVIADA;
      return null;

    case 'proposta_aceita':
      if (statusAtual !== STATUS_LEAD.GANHO && statusAtual !== STATUS_LEAD.CANCELADO) {
        return STATUS_LEAD.GANHO;
      }
      return null;

    default:
      return null;
  }
}

export { criarEntradaTimeline, adicionarEntradaTimeline };
export { LD_ERROR_CODES } from './errorCodes.js';
