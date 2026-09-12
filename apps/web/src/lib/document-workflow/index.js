/**
 * lib/document-workflow/index.js
 *
 * SDP CUTOVER FINAL · Etapa 3.3 (2026-07-22) — Camada de Workflow Documental,
 * INDEPENDENTE do SDP e do motor legado `DocumentEngine`. Responsabilidade
 * única: o ciclo de vida de um documento JÁ GERADO (`documentos_gerados`) —
 * aprovar, cancelar, enviar para revisão, publicar, arquivar, restaurar,
 * excluir (soft delete). NUNCA gera documento, NUNCA renderiza template,
 * NUNCA conhece HTML/DDS/Placeholder Engine — recebe só um `documentoId` e
 * altera seu `status`.
 *
 * ORIGEM: extraído do motor legado (`lib/documentEngine/index.js`, métodos
 * `transicionarEstado`/`aprovar`/`cancelar`/`enviarParaRevisao`/`arquivar`,
 * linhas 485-540 — auditado nesta etapa). A tabela de transições abaixo é a
 * MESMA (nenhuma regra de negócio mudou); o que muda é o dono do código —
 * antes vivia dentro do motor de geração, agora vive numa camada própria,
 * consumida por QUALQUER produtor de documento (SDP ou legado, indistinto —
 * ambos escrevem em `documentos_gerados` com o mesmo shape, ver
 * `geracao-consumidor/index.js`).
 *
 * NOVIDADE desta etapa: estado `excluido` (soft delete) + `restaurar()`.
 * Antes, "excluir" em `hooks/useDocGerados.js`/`GestaoDocumentosPage.jsx`
 * era `docsSvc.deletar()` — DELETE físico (cascadeDelete apaga o histórico
 * junto). Isso contraria a decisão já registrada em
 * `docs/document-platform/adrs/ADR-014-document-center.md`
 * (D-08: "sem exclusão física pela UI, só Arquivar/Restaurar") e a
 * exigência desta etapa (preservar histórico/auditoria, nunca apagar por
 * padrão). `excluido` é um estado terminal REVERSÍVEL (distinto de
 * `arquivado`, que é fim de ciclo normal do documento) — `estado_anterior_
 * workflow` (migration 151) grava de onde o documento veio, para
 * `restaurar()` saber para onde voltar. O DELETE físico (`docsSvc.
 * deletar()`) continua existindo no service como exceção documentada — ver
 * `EXCECAO_DELETE_FISICO` abaixo.
 *
 * Nenhuma validação aqui passa pelo BusinessRulesEngine (BR-055/BR-058) —
 * essas regras só existiam para o `DocumentEngine`; duplicá-las aqui via um
 * motor de regras genérico contrariaria o objetivo desta etapa ("o Workflow
 * não deve conhecer" outros motores). A tabela de transição já é a fonte
 * única da verdade, verificada localmente (`podeTransicionar`).
 */
import { docsGerados as docsSvc, docHistorico as histSvc } from '@/services/documentosService';

/** 9 estados — os 8 originais do motor legado + `excluido` (novo, Etapa 3.3). */
export const ESTADOS = Object.freeze([
  'rascunho', 'gerado', 'em_revisao', 'aprovado', 'pdf_gerado', 'assinado', 'arquivado', 'cancelado', 'excluido',
]);

/**
 * Tabela de transições — IDÊNTICA à `WORKFLOW_TRANSICOES` do `DocumentEngine`
 * (`lib/documentEngine/index.js:88-99`) para os 8 estados originais.
 * `excluido` não aparece como destino aqui de propósito: exclusão é uma ação
 * própria (`excluir()`, abaixo), disponível a partir de qualquer estado não-
 * terminal-por-exclusão, não uma transição comum do fluxo principal —
 * mantém a tabela de fluxo "limpa" (o que o documento faz normalmente) e
 * `excluir`/`restaurar` como o par de exceção (mesma filosofia de
 * Arquivar/Restaurar do ADR-014).
 */
export const TRANSICOES = Object.freeze({
  rascunho: ['gerado', 'cancelado'],
  gerado: ['em_revisao', 'aprovado', 'cancelado'],
  em_revisao: ['gerado', 'aprovado', 'cancelado'],
  aprovado: ['pdf_gerado', 'arquivado', 'cancelado'],
  pdf_gerado: ['assinado', 'arquivado', 'cancelado'],
  assinado: ['arquivado'],
  arquivado: [],
  cancelado: [],
  excluido: [],
});

/** Mapa de ação de histórico por estado destino — mesma semântica de `_mapearAcaoHistorico` do DocumentEngine (`index.js:711-722`), mais `excluido` (valor já existente no enum `doc_historico.acao`, nunca usado até esta etapa). */
const ACAO_HISTORICO_POR_ESTADO = Object.freeze({
  gerado: 'gerado',
  em_revisao: 'editado',
  aprovado: 'aprovado',
  pdf_gerado: 'editado',
  assinado: 'aprovado',
  arquivado: 'editado',
  cancelado: 'cancelado',
  excluido: 'excluido',
});

/** @returns {boolean} true se `novoEstado` é um destino válido do fluxo comum a partir de `estadoAtual` (tabela `TRANSICOES`). */
export function podeTransicionar(estadoAtual, novoEstado) {
  return (TRANSICOES[estadoAtual] ?? []).includes(novoEstado);
}

/** Excluir é permitido de qualquer estado exceto já-excluído (idempotente, nunca lança). */
export function podeExcluir(estadoAtual) {
  return estadoAtual !== 'excluido';
}

/**
 * Metadados de UI por estado (label/cor/terminal) — MESMO conteúdo de
 * `WORKFLOW_ESTADOS`/`WORKFLOW_COR_CLASSES` do `DocumentEngine`
 * (`lib/documentEngine/index.js:102-122`), mais a entrada `excluido` (nova).
 * Isso não é regra de negócio de geração — é só rótulo/cor de badge — mas
 * como hoje só existia dentro do motor legado, e o objetivo desta etapa é
 * "nenhuma responsabilidade de workflow permanece no SDP/DocumentEngine",
 * a metadata do ciclo de vida migra para cá junto com as transições.
 */
export const ESTADOS_METADATA = Object.freeze({
  rascunho: { label: 'Rascunho', cor: 'muted', terminal: false, requerAcao: false },
  gerado: { label: 'Gerado', cor: 'blue', terminal: false, requerAcao: true },
  em_revisao: { label: 'Em Revisão', cor: 'amber', terminal: false, requerAcao: true },
  aprovado: { label: 'Aprovado', cor: 'emerald', terminal: false, requerAcao: false },
  pdf_gerado: { label: 'PDF Gerado', cor: 'violet', terminal: false, requerAcao: false },
  assinado: { label: 'Assinado', cor: 'emerald', terminal: false, requerAcao: false },
  arquivado: { label: 'Arquivado', cor: 'slate', terminal: true, requerAcao: false },
  cancelado: { label: 'Cancelado', cor: 'red', terminal: true, requerAcao: false },
  excluido: { label: 'Excluído', cor: 'red', terminal: true, requerAcao: false },
});

export const COR_CLASSES = Object.freeze({
  muted: 'bg-muted text-muted-foreground',
  blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  emerald: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  violet: 'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-400',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  red: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
});

/** Restaurar só faz sentido a partir de `arquivado` ou `excluido` — os 2 estados que gravam `estado_anterior_workflow`. */
export function podeRestaurar(estadoAtual) {
  return estadoAtual === 'arquivado' || estadoAtual === 'excluido';
}

async function _registrarHistorico(documentoId, { acao, descricao, conteudoAnterior }) {
  try {
    await histSvc.criar({
      documento_id: documentoId,
      acao,
      descricao: descricao ?? '',
      conteudo_anterior: conteudoAnterior ?? '',
    });
  } catch (e) {
    // Mesma filosofia do DocumentEngine (`_registrarHistorico`, index.js:621-632):
    // falha ao registrar histórico é logada, mas NUNCA bloqueia a transição —
    // o estado do documento é a fonte de verdade; o histórico é auditoria
    // best-effort.
    console.error('[document-workflow] falha ao registrar histórico (transição já aplicada, não é revertida):', e);
  }
}

/**
 * Transição genérica de estado — usada pelos atalhos semânticos abaixo.
 * Fail-closed: lança se o estado for desconhecido ou a transição não constar
 * em `TRANSICOES`. Nunca usada para `excluido` (ver `excluir()`, que tem
 * regra própria — permitida de qualquer estado não-excluído, não só dos
 * listados em `TRANSICOES`).
 */
export async function transicionarEstado(documentoId, novoEstado, opcoes = {}) {
  if (!ESTADOS.includes(novoEstado)) {
    throw new Error(`[document-workflow] estado desconhecido: "${novoEstado}" (válidos: ${ESTADOS.join(', ')})`);
  }
  const atual = await docsSvc.buscarPorId(documentoId);
  if (!podeTransicionar(atual.status, novoEstado)) {
    throw new Error(`[document-workflow] transição inválida: "${atual.status}" → "${novoEstado}"`);
  }
  const atualizado = await docsSvc.atualizar(documentoId, { status: novoEstado });
  await _registrarHistorico(documentoId, {
    acao: ACAO_HISTORICO_POR_ESTADO[novoEstado] ?? 'editado',
    descricao: opcoes.descricao,
    conteudoAnterior: atual.status,
  });
  return atualizado;
}

export const aprovar = (documentoId, opcoes) => transicionarEstado(documentoId, 'aprovado', opcoes);
export const cancelar = (documentoId, opcoes) => transicionarEstado(documentoId, 'cancelado', opcoes);
export const enviarParaRevisao = (documentoId, opcoes) => transicionarEstado(documentoId, 'em_revisao', opcoes);
/**
 * "Publicar" (ação pedida nesta etapa) mapeia para o estado real `pdf_gerado`
 * — o schema de `documentos_gerados` (migration 021) não tem um estado
 * literal "publicado"; `pdf_gerado` já significa "artefato final gerado",
 * o equivalente funcional mais próximo. Renomear o estado no banco para
 * "publicado" seria uma migration bem mais arriscada por zero ganho real
 * (mesma semântica) — mantida a nomenclatura real e documentada aqui a
 * correspondência.
 */
export const publicar = (documentoId, opcoes) => transicionarEstado(documentoId, 'pdf_gerado', opcoes);

/** Arquivar grava `estado_anterior_workflow` (novo, migration 151) para `restaurar()` saber para onde voltar. Idempotente. */
export async function arquivar(documentoId, opcoes = {}) {
  const atual = await docsSvc.buscarPorId(documentoId);
  if (atual.status === 'arquivado') return atual;
  if (!podeTransicionar(atual.status, 'arquivado')) {
    throw new Error(`[document-workflow] transição inválida: "${atual.status}" → "arquivado"`);
  }
  const atualizado = await docsSvc.atualizar(documentoId, { status: 'arquivado', estado_anterior_workflow: atual.status });
  await _registrarHistorico(documentoId, { acao: 'editado', descricao: opcoes.descricao, conteudoAnterior: atual.status });
  return atualizado;
}

/**
 * Excluir (soft delete) — NUNCA remove o registro fisicamente. Grava
 * `estado_anterior_workflow` (para `restaurar()`) e muda `status` para
 * `excluido`; histórico e o próprio documento continuam íntegros no banco.
 * Idempotente (excluir um já-excluído não faz nada, não lança).
 */
export async function excluir(documentoId, opcoes = {}) {
  const atual = await docsSvc.buscarPorId(documentoId);
  if (atual.status === 'excluido') return atual;
  if (!podeExcluir(atual.status)) {
    throw new Error(`[document-workflow] não é possível excluir um documento no estado "${atual.status}"`);
  }
  const atualizado = await docsSvc.atualizar(documentoId, { status: 'excluido', estado_anterior_workflow: atual.status });
  await _registrarHistorico(documentoId, { acao: 'excluido', descricao: opcoes.descricao, conteudoAnterior: atual.status });
  return atualizado;
}

/**
 * Restaurar — inverso de `arquivar()`/`excluir()`. Volta para o estado
 * salvo em `estado_anterior_workflow`; se por algum motivo esse campo
 * estiver vazio (ex.: documento arquivado antes da migration 151, sem o
 * campo preenchido), cai no estado `gerado` — o mais neutro/seguro
 * (nunca pula direto para `aprovado`/`assinado` sem o histórico confirmar).
 */
export async function restaurar(documentoId, opcoes = {}) {
  const atual = await docsSvc.buscarPorId(documentoId);
  if (!podeRestaurar(atual.status)) {
    throw new Error(`[document-workflow] só é possível restaurar documentos arquivados ou excluídos (estado atual: "${atual.status}")`);
  }
  const destino = atual.estado_anterior_workflow || 'gerado';
  const atualizado = await docsSvc.atualizar(documentoId, { status: destino, estado_anterior_workflow: '' });
  await _registrarHistorico(documentoId, {
    acao: 'editado',
    descricao: opcoes.descricao ?? `Restaurado (estava "${atual.status}")`,
    conteudoAnterior: atual.status,
  });
  return atualizado;
}

/**
 * EXCECAO_DELETE_FISICO (documentada por exigência desta etapa): o DELETE
 * físico real (`services/documentosService.js` → `docsGerados.deletar()`,
 * com `cascadeDelete: true` sobre `doc_historico` — apaga o histórico
 * junto) CONTINUA existindo no service, mas este módulo de Workflow
 * deliberadamente NÃO o expõe nem o usa — nenhuma função acima chama
 * `docsSvc.deletar()`. É uma via de escape de administração/dado de teste
 * (ex.: limpar documentos de homologação), fora do ciclo de vida normal.
 * Qualquer tela de negócio (Gestão de Documentos, Document Center) deve
 * usar `excluir()` (soft delete) — nunca `docsSvc.deletar()` diretamente.
 */
export const EXCECAO_DELETE_FISICO = Object.freeze({
  onde: 'services/documentosService.js → docsGerados.deletar()',
  motivo: 'Via de administração/limpeza de dado de teste — não é ação de workflow de negócio',
  usoRecomendado: 'Nunca a partir de UI de negócio; usar excluir() (soft delete) deste módulo',
});
