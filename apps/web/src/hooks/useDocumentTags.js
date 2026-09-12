/**
 * useDocumentTags.js — Hook de Tags do Documento Lógico
 * (Sprint Técnico 2 · B-10, Plano Técnico de Implementação · Document Center)
 *
 * Responsabilidade: estado (tags, loading, erro) e ação de atualização de
 * Tags de um documento — única interface usada pela UI para esta
 * capacidade. Reaproveita exclusivamente `documentCenterService.js`
 * (`obterDocumentoLogico`/`atualizarTagsDocumento`) — nenhuma query própria
 * ao PocketBase, nenhuma regra de negócio nova aqui.
 *
 * Fora de escopo: renderização de UI (Incremento 5, componente próprio).
 *
 * @param {string|null} documentoLogicoId - `documento.documento_logico_id` do registro selecionado; `null` quando nenhum documento está selecionado ou o documento ainda não tem Documento Lógico (pré-backfill)
 */
import { useState, useEffect, useCallback } from 'react';
import { documentCenterService } from '@/services/documentCenterService';

export function useDocumentTags(documentoLogicoId) {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState(null);

  const carregar = useCallback(async () => {
    if (!documentoLogicoId) {
      setTags([]);
      return;
    }
    setLoading(true);
    setErro(null);
    try {
      const logico = await documentCenterService.obterDocumentoLogico(documentoLogicoId);
      setTags(logico?.tags || []);
    } catch (e) {
      setErro(e);
      setTags([]);
    } finally {
      setLoading(false);
    }
  }, [documentoLogicoId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  /**
   * Substitui integralmente as tags do documento (não faz merge — mesmo
   * contrato de `atualizarTagsDocumento`). Atualiza o estado local somente
   * após confirmação do servidor.
   */
  const atualizarTags = useCallback(async (novasTags) => {
    if (!documentoLogicoId) return;
    setErro(null);
    try {
      await documentCenterService.atualizarTagsDocumento(documentoLogicoId, novasTags);
      setTags(Array.isArray(novasTags) ? novasTags.filter((t) => typeof t === 'string' && t.trim() !== '') : []);
    } catch (e) {
      setErro(e);
      throw e;
    }
  }, [documentoLogicoId]);

  return { tags, loading, erro, atualizarTags, recarregar: carregar };
}

export default useDocumentTags;
