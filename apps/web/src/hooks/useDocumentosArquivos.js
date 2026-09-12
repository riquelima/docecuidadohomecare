/**
 * useDocumentosArquivos.js — Hook de orquestração do módulo de Anexos (DMS)
 * Sprint 11 — Fase 2
 *
 * Cobre a collection `documentos_arquivos` (upload de arquivos, ao contrário de
 * `documentos_gerados`, que é conteúdo HTML gerado a partir de Templates — módulo
 * "Modelos"). Reaproveita a mesma filosofia de máquina de estados do DocumentEngine
 * (WORKFLOW_COR_CLASSES), mas com o vocabulário de 7 estados definido na migration 060.
 *
 * Regra: UI não decide transição — só chama transicionarStatus(), que valida contra
 * WORKFLOW_TRANSICOES_ANEXO antes de gravar. Nunca sobrescreve um documento: nova
 * versão = novo registro, encadeado via documento_anterior_id + motivo_versao obrigatório.
 */

import { useState, useCallback } from 'react';
// SDP CUTOVER FINAL (2026-07-22) — migrado de `documentEngineService`
// (motor legado) para `document-workflow` (Etapa 3.3); mesmas classes de
// cor, apenas nova origem — este hook nunca usou DocumentEngine para gerar
// documentos (é o módulo de Anexos/upload, `documentos_arquivos`), só
// reaproveitava a paleta de cores do workflow documental.
import { COR_CLASSES as WORKFLOW_COR_CLASSES } from '@/lib/document-workflow/index.js';
// A0.3: DAL — acesso via services
import * as arquivosSvc from '@/services/documentosArquivosService';
import * as vinculosSvc from '@/services/documentoVinculosService';

export const TIPOS_DOCUMENTO_ANEXO = {
  rg:                       'RG',
  cpf:                      'CPF',
  cnh:                      'CNH',
  comprovante_residencia:   'Comprovante de Residência',
  cartao_sus:               'Cartão SUS',
  procuracao:               'Procuração',
  aditivo_contratual:       'Aditivo Contratual',
  documento_medico:         'Documento Médico',
  prescricao:               'Prescrição',
  exame:                    'Exame',
  certificado:              'Certificado',
  documento_profissional:   'Documento Profissional',
  documento_interno:        'Documento Interno',
  outro:                    'Outro',
};

// Ciclo oficial (migration 060 / Sprint 11):
// rascunho → em_revisao → aprovado → assinado → vigente → arquivado
//                                                        ↘ cancelado (a partir de qualquer estado não-terminal)
export const WORKFLOW_ESTADOS_ANEXO = Object.freeze({
  rascunho:   { label: 'Rascunho',   cor: 'muted',   terminal: false },
  em_revisao: { label: 'Em Revisão', cor: 'amber',   terminal: false },
  aprovado:   { label: 'Aprovado',   cor: 'emerald', terminal: false },
  assinado:   { label: 'Assinado',   cor: 'violet',  terminal: false },
  vigente:    { label: 'Vigente',    cor: 'blue',    terminal: false },
  arquivado:  { label: 'Arquivado',  cor: 'slate',   terminal: true  },
  cancelado:  { label: 'Cancelado',  cor: 'red',     terminal: true  },
});

export const WORKFLOW_TRANSICOES_ANEXO = Object.freeze({
  rascunho:   ['em_revisao', 'cancelado'],
  em_revisao: ['rascunho', 'aprovado', 'cancelado'],
  aprovado:   ['assinado', 'vigente', 'arquivado', 'cancelado'],
  assinado:   ['vigente', 'arquivado'],
  vigente:    ['arquivado'],
  arquivado:  [],
  cancelado:  [],
});

export const transicaoAnexoPermitida = (estadoAtual, novoEstado) =>
  (WORKFLOW_TRANSICOES_ANEXO[estadoAtual] || []).includes(novoEstado);

export const classesStatusAnexo = (status) => {
  const estado = WORKFLOW_ESTADOS_ANEXO[status];
  if (!estado) return 'bg-muted text-muted-foreground';
  return WORKFLOW_COR_CLASSES[estado.cor] || 'bg-muted text-muted-foreground';
};

// Entidades de baixo volume roteadas para documento_vinculos (modelo híbrido — item 23 DECISOES_PENDENTES.md)
const ENTIDADES_VIA_VINCULO = new Set(vinculosSvc.ENTIDADE_COLECOES);

// Sprint 11 — Fase 3 (item 24, migration 061): espelha exatamente o
// createRule/updateRule/deleteRule de `documentos_arquivos` no PocketBase.
// enfermagem/comercial/visualizacao têm leitura (list/view) mas NÃO escrita —
// a UI deve esconder só os botões de escrita, nunca a aba inteira.
export const DOC_ANEXOS_WRITE_ROLES = Object.freeze(['admin', 'coordenacao', 'rh']);
export const podeEscreverAnexos = (role) => DOC_ANEXOS_WRITE_ROLES.includes(role);

export const useDocumentosArquivos = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  /**
   * Lista paginada com filtros (tela do módulo).
   * `filters.extraFilter` (Fase 2 — Módulo Anexos, 2026-07-23): filtro
   * PocketBase pronto (ex.: vindo de `anexosService.montarFiltroAnexosPorVinculo`,
   * para os filtros "Tipo de vínculo"/"Registro") — opcional, sempre envolvido
   * em parênteses antes de ser combinado com os demais (pode conter `||`).
   * Chamadores existentes não passam este campo — comportamento inalterado.
   */
  const fetchArquivos = useCallback(async (page = 1, filters = {}, sort = '-created', perPage = 20) => {
    setLoading(true);
    setError(null);
    try {
      const filterParts = [];
      if (filters.tipo && filters.tipo !== 'todos') filterParts.push(`tipo_documento = "${filters.tipo}"`);
      if (filters.status && filters.status !== 'todos') filterParts.push(`status = "${filters.status}"`);
      if (filters.pacienteId) filterParts.push(`paciente_id = "${filters.pacienteId}"`);
      if (filters.profissionalId) filterParts.push(`profissional_id = "${filters.profissionalId}"`);
      if (filters.contratoId) filterParts.push(`contrato_id = "${filters.contratoId}"`);
      if (filters.busca) filterParts.push(`titulo ~ "${filters.busca}"`);
      if (filters.extraFilter) filterParts.push(`(${filters.extraFilter})`);

      return arquivosSvc.listarPaginado(page, perPage, {
        filter: filterParts.join(' && '),
        sort,
        expand: 'paciente_id,profissional_id,contrato_id,criado_por',
      });
    } catch (err) {
      console.error('[useDocumentosArquivos] fetchArquivos:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getArquivo = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      return arquivosSvc.buscarPorId(id, { expand: 'paciente_id,profissional_id,contrato_id,criado_por' });
    } catch (err) {
      console.error('[useDocumentosArquivos] getArquivo:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Salva (cria) um anexo. Upload sempre cria um registro novo — nunca edita o
   * arquivo de um registro existente "no lugar" (isso é o papel de novaVersao()).
   * `vinculo` opcional: { entidadeColecao, entidadeId } para entidades de baixo
   * volume (PAD/Empresa/Colaborador/Cliente) — grava também em documento_vinculos.
   */
  const criarArquivo = useCallback(async (payload, vinculo = null) => {
    setLoading(true);
    setError(null);
    try {
      const data = { ...payload, status: payload.status || 'rascunho', versao: 1 };
      const criado = await arquivosSvc.criar(data);

      if (vinculo && ENTIDADES_VIA_VINCULO.has(vinculo.entidadeColecao)) {
        await vinculosSvc.criar({
          documento_colecao: 'documentos_arquivos',
          documento_id: criado.id,
          entidade_colecao: vinculo.entidadeColecao,
          entidade_id: vinculo.entidadeId,
        });
      }
      return criado;
    } catch (err) {
      console.error('[useDocumentosArquivos] criarArquivo:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /** Atualiza apenas metadados (título, observações, data_validade) — nunca o arquivo em si nem o status. */
  const atualizarMetadados = useCallback(async (id, payload) => {
    setLoading(true);
    setError(null);
    try {
      const { arquivo, status, versao, documento_anterior_id, ...metadados } = payload;
      return await arquivosSvc.atualizar(id, metadados);
    } catch (err) {
      console.error('[useDocumentosArquivos] atualizarMetadados:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Cria uma NOVA VERSÃO de um anexo existente (novo arquivo + motivo obrigatório).
   * O registro anterior nunca é sobrescrito — permanece intacto no histórico,
   * encadeado via documento_anterior_id no novo registro.
   */
  const novaVersao = useCallback(async (anexoAtual, novoArquivoPayload, motivoVersao) => {
    if (!motivoVersao || !motivoVersao.trim()) {
      throw new Error('Motivo da nova versão é obrigatório.');
    }
    setLoading(true);
    setError(null);
    try {
      const data = {
        tipo_documento: anexoAtual.tipo_documento,
        titulo: anexoAtual.titulo,
        paciente_id: anexoAtual.paciente_id || undefined,
        profissional_id: anexoAtual.profissional_id || undefined,
        contrato_id: anexoAtual.contrato_id || undefined,
        observacoes: anexoAtual.observacoes || '',
        data_validade: anexoAtual.data_validade || undefined,
        ...novoArquivoPayload, // deve conter `arquivo` (File novo)
        status: 'rascunho',
        versao: (anexoAtual.versao || 1) + 1,
        motivo_versao: motivoVersao.trim(),
        documento_anterior_id: anexoAtual.id,
      };
      return await arquivosSvc.criar(data);
    } catch (err) {
      console.error('[useDocumentosArquivos] novaVersao:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /** Transiciona status validando contra o workflow oficial do módulo de Anexos. */
  const transicionarStatus = useCallback(async (id, statusAtual, novoStatus) => {
    if (!transicaoAnexoPermitida(statusAtual, novoStatus)) {
      throw new Error(`Transição de "${statusAtual}" para "${novoStatus}" não é permitida.`);
    }
    setLoading(true);
    setError(null);
    try {
      return await arquivosSvc.atualizar(id, { status: novoStatus });
    } catch (err) {
      console.error('[useDocumentosArquivos] transicionarStatus:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /** Busca a cadeia completa de versões (mais recente → mais antiga). */
  const fetchHistoricoVersoes = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      return await arquivosSvc.listarCadeiaVersoes(id);
    } catch (err) {
      console.error('[useDocumentosArquivos] fetchHistoricoVersoes:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Exclui um anexo (e seus vínculos genéricos, se houver).
   * Preferir arquivar/cancelar — exclusão real só para engano de cadastro.
   */
  const deleteArquivo = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      await vinculosSvc.deletarPorDocumento('documentos_arquivos', id);
      await arquivosSvc.deletar(id);
    } catch (err) {
      console.error('[useDocumentosArquivos] deleteArquivo:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    fetchArquivos,
    getArquivo,
    criarArquivo,
    atualizarMetadados,
    novaVersao,
    transicionarStatus,
    fetchHistoricoVersoes,
    deleteArquivo,
  };
};
