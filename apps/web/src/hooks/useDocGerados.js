/**
 * useDocGerados.js — Hook de operações sobre documentos gerados e histórico
 * Sprint 8.1 — Workflow completo com 8 estados
 *
 * SDP CUTOVER FINAL · Etapa 3.3 (2026-07-22) — WORKFLOW MIGRADO: todas as
 * transições de estado (`transicionarEstado`, `aprovarDocumento`,
 * `cancelarDocumento`, `enviarParaRevisao`, `arquivarDocumento`) e a
 * exclusão (`deleteDocumento`/`deleteDocumentosEmMassa`, agora SOFT DELETE)
 * passaram a delegar à camada independente `lib/document-workflow/index.js`
 * — NÃO mais ao `DocumentEngine`. `WORKFLOW_ESTADOS`/`WORKFLOW_TRANSICOES`/
 * `WORKFLOW_COR_CLASSES` também migraram de origem (mesmo conteúdo, agora
 * vindos de `document-workflow`, não mais do motor de geração) — nenhuma
 * mudança de contrato para quem consome estes exports
 * (`GestaoDocumentosPage.jsx`, `DocumentoViewer.jsx`).
 *
 * SDP CUTOVER FINAL · Etapa 3.4 (2026-07-22) — GERAÇÃO MIGRADA: a função
 * `gerarDocumento` (que chamava `DocumentEngine.generate()`) foi REMOVIDA
 * deste hook — `GerarDocumentoModal.jsx` (seu único consumidor) passou a
 * chamar `gerarDocumentoViaSdp()` diretamente. Nenhum outro arquivo
 * destruturava `gerarDocumento` deste hook (confirmado por busca em todo o
 * `src/`) — remoção segura, sem quebra de contrato para ninguém. Com isso,
 * `DocumentEngine`/`documentEngineService` deixam de ser importados por
 * este arquivo.
 *
 * FASE 6 (SDP — Migração dos Consumidores Externos para Document Projection):
 * `fetchDocGerados` e `fetchHistorico` delegam à Document Projection
 * (Categoria A — repasse fino, mesmo shape de retorno). `getDocumento` NÃO
 * foi migrada (Categoria C — a Projection não tem operação "obter por id").
 * `fetchDocGerados` agora também exclui `status = "excluido"` da listagem
 * padrão por padrão (Etapa 3.3 — um documento excluído não deve aparecer
 * nas listagens, salvo filtro explícito).
 */

import { useState, useCallback } from 'react';
import {
  ESTADOS_METADATA as WORKFLOW_ESTADOS,
  TRANSICOES as WORKFLOW_TRANSICOES,
  COR_CLASSES as WORKFLOW_COR_CLASSES,
  transicionarEstado as workflowTransicionarEstado,
  aprovar as workflowAprovar,
  cancelar as workflowCancelar,
  enviarParaRevisao as workflowEnviarParaRevisao,
  arquivar as workflowArquivar,
  excluir as workflowExcluir,
  restaurar as workflowRestaurar,
} from '@/lib/document-workflow/index.js';
// A0.3: DAL — acesso via services (mantido apenas para `getDocumento`, ver nota da Fase 6 acima)
import { docsGerados as docsSvc } from '@/services/documentosService';
// FASE 6: leituras migradas para a Document Projection (ver nota acima)
import { listarDocumentosProjetados, listarHistoricoProjetado } from '@/lib/document-center/projections/DocumentProjection.js';

// Re-exportar (agora de document-workflow) para componentes usarem de um único local
export { WORKFLOW_ESTADOS, WORKFLOW_TRANSICOES, WORKFLOW_COR_CLASSES };

/**
 * Mapa de label de ação do histórico.
 */
export const ACOES_HISTORICO = {
  gerado:      'Gerado',
  visualizado: 'Visualizado',
  editado:     'Editado / Revisado',
  aprovado:    'Aprovado / Assinado',
  cancelado:   'Cancelado',
  nova_versao: 'Nova Versão',
  excluido:    'Excluído',
};

/**
 * Retorna as classes CSS para um estado do workflow.
 * @param {string} status
 */
export const classesStatus = (status) => {
  const estado = WORKFLOW_ESTADOS[status];
  if (!estado) return 'bg-muted text-muted-foreground';
  return WORKFLOW_COR_CLASSES[estado.cor] || 'bg-muted text-muted-foreground';
};

export const useDocGerados = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  /**
   * Busca lista paginada de documentos gerados.
   *
   * FASE 6: delegada a `DocumentProjection.listarDocumentosProjetados` —
   * repasse fino verificado idêntico a `docsGerados.listarPaginado`
   * (mesmo shape `{ dados, paginacao }`, mesmo `expand` padrão da DAL,
   * mesma semântica de filtro vazio). Categoria A — nenhuma mudança de
   * contrato para os consumidores (`GestaoDocumentosPage.jsx`).
   */
  const fetchDocGerados = useCallback(async (page = 1, filters = {}, sort = '-created', perPage = 20) => {
    setLoading(true);
    setError(null);
    try {
      const filterParts = [];
      if (filters.status && filters.status !== 'todos') {
        filterParts.push(`status = "${filters.status}"`);
      } else {
        // Etapa 3.3: documento excluído (soft delete) não aparece na listagem
        // padrão — só se o usuário filtrar explicitamente por status="excluido".
        filterParts.push(`status != "excluido"`);
      }
      if (filters.pacienteId && filters.pacienteId !== 'todos') {
        filterParts.push(`paciente_id = "${filters.pacienteId}"`);
      }
      if (filters.templateId && filters.templateId !== 'todos') {
        filterParts.push(`template_id = "${filters.templateId}"`);
      }
      if (filters.busca) {
        filterParts.push(`titulo ~ "${filters.busca}"`);
      }

      // FASE 6: via Document Projection — retorna { dados, paginacao }
      return await listarDocumentosProjetados({
        page,
        perPage,
        filter: filterParts.join(' && '),
        sort,
      });
    } catch (err) {
      console.error('[useDocGerados] fetchDocGerados:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Busca um documento por ID com expand completo.
   *
   * FASE 6: NÃO migrada (Categoria C) — a Document Projection ainda não
   * tem uma operação "obter um `documentos_gerados` por id" (suas
   * operações são keyed por Documento Lógico, não por instância). Ver
   * relatório de entrega da Fase 6.
   */
  const getDocumento = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      return docsSvc.buscarPorId(id); // A0.3: via service
    } catch (err) {
      console.error('[useDocGerados] getDocumento:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Transiciona um documento para qualquer estado válido do workflow.
   * Etapa 3.3: delega a `document-workflow` (não mais `DocumentEngine`).
   */
  const transicionarEstado = useCallback(async (id, novoEstado, descricao) => {
    setLoading(true);
    setError(null);
    try {
      return await workflowTransicionarEstado(id, novoEstado, { descricao });
    } catch (err) {
      console.error('[useDocGerados] transicionarEstado:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Atalhos semânticos (Etapa 3.3: via document-workflow) ──────────────────

  const aprovarDocumento = useCallback(async (id, descricao) => {
    setLoading(true);
    setError(null);
    try {
      return await workflowAprovar(id, { descricao });
    } catch (err) {
      console.error('[useDocGerados] aprovarDocumento:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const cancelarDocumento = useCallback(async (id, descricao) => {
    setLoading(true);
    setError(null);
    try {
      return await workflowCancelar(id, { descricao });
    } catch (err) {
      console.error('[useDocGerados] cancelarDocumento:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const enviarParaRevisao = useCallback(async (id, descricao) => {
    setLoading(true);
    setError(null);
    try {
      return await workflowEnviarParaRevisao(id, { descricao });
    } catch (err) {
      console.error('[useDocGerados] enviarParaRevisao:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const arquivarDocumento = useCallback(async (id, descricao) => {
    setLoading(true);
    setError(null);
    try {
      return await workflowArquivar(id, { descricao });
    } catch (err) {
      console.error('[useDocGerados] arquivarDocumento:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Restaura um documento arquivado ou excluído para o estado em que estava
   * antes (Etapa 3.3 — novo).
   */
  const restaurarDocumento = useCallback(async (id, descricao) => {
    setLoading(true);
    setError(null);
    try {
      return await workflowRestaurar(id, { descricao });
    } catch (err) {
      console.error('[useDocGerados] restaurarDocumento:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Exclui um documento — Etapa 3.3: SOFT DELETE (via `document-workflow`).
   * NÃO apaga fisicamente o registro nem o histórico (antes era
   * `docsSvc.deletar()`, DELETE físico com `cascadeDelete` sobre
   * `doc_historico` — ver ADR-014 D-08, que já vetava exclusão física pela
   * UI). O documento passa a `status: "excluido"`, some das listagens
   * padrão e pode ser restaurado via `restaurarDocumento`.
   */
  const deleteDocumento = useCallback(async (id, descricao) => {
    setLoading(true);
    setError(null);
    try {
      await workflowExcluir(id, { descricao });
    } catch (err) {
      console.error('[useDocGerados] deleteDocumento:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Exclui (soft delete) múltiplos documentos gerados de uma vez (ação em
   * massa). Cada exclusão é tentada individualmente para que uma falha
   * isolada não interrompa a exclusão dos demais selecionados.
   *
   * @param {string[]} ids
   * @returns {{ sucesso: string[], falha: {id: string, erro: string}[] }}
   */
  const deleteDocumentosEmMassa = useCallback(async (ids) => {
    setLoading(true);
    setError(null);
    const sucesso = [];
    const falha = [];
    try {
      for (const id of ids) {
        try {
          await workflowExcluir(id);
          sucesso.push(id);
        } catch (err) {
          falha.push({ id, erro: err.message || 'Erro ao excluir.' });
        }
      }
      return { sucesso, falha };
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Busca o histórico de um documento específico.
   *
   * FASE 6: delegada a `DocumentProjection.listarHistoricoProjetado` —
   * repasse fino verificado idêntico a `docHistorico.listarPorDocumento`
   * (mesma collection, mesmo filtro/ordenação, mesmo shape de array).
   * Categoria A — nenhuma mudança de contrato para os consumidores
   * (`DocumentoViewer.jsx`).
   */
  const fetchHistorico = useCallback(async (documentoId) => {
    setLoading(true);
    setError(null);
    try {
      // FASE 6: via Document Projection
      return await listarHistoricoProjetado(documentoId);
    } catch (err) {
      console.error('[useDocGerados] fetchHistorico:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    fetchDocGerados,
    getDocumento,
    transicionarEstado,
    aprovarDocumento,
    cancelarDocumento,
    enviarParaRevisao,
    arquivarDocumento,
    restaurarDocumento,
    deleteDocumento,
    deleteDocumentosEmMassa,
    fetchHistorico,
  };
};
