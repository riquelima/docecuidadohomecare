/**
 * useDocumentFavoritos.js — Hook de Favoritos (usuário×documento)
 * (Sprint Técnico 2 · B-10, Plano Técnico de Implementação · Document Center)
 *
 * Responsabilidade: lista de favoritos do usuário autenticado + alternância
 * (favoritar/desfavoritar) por documento — única interface usada pela UI
 * para esta capacidade. Reaproveita exclusivamente
 * `documentCenterService.js` (`listarFavoritosDoUsuario`/`marcarFavorito`/
 * `desmarcarFavorito`) — nenhuma query própria ao PocketBase, nenhuma regra
 * de negócio nova aqui.
 *
 * Usuário lido em tempo de chamada via `pb.authStore.model?.id` — mesmo
 * padrão já usado em `useDocumentCenter.js` (`pb.authStore.model?.role`) e
 * em `geracao-consumidor/index.js` (`pb.authStore.model?.id`).
 *
 * Serve tanto o caso "estrela por documento" (via `isFavorito`/
 * `alternarFavorito`) quanto o caso "lista de Favoritos" (nav, BPS §8) —
 * um único hook, sem duplicar a busca de favoritos em dois lugares.
 *
 * Fora de escopo: renderização de UI (Incremento 6, componente próprio).
 */
import { useState, useEffect, useCallback } from 'react';
import pb from '@/lib/pocketbaseClient';
import { documentCenterService } from '@/services/documentCenterService';

export function useDocumentFavoritos() {
  const [favoritos, setFavoritos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState(null);

  const usuarioId = pb.authStore.model?.id;

  const carregar = useCallback(async () => {
    if (!usuarioId) {
      setFavoritos([]);
      return;
    }
    setLoading(true);
    setErro(null);
    try {
      const lista = await documentCenterService.listarFavoritosDoUsuario(usuarioId);
      setFavoritos(lista);
    } catch (e) {
      setErro(e);
      setFavoritos([]);
    } finally {
      setLoading(false);
    }
  }, [usuarioId]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  /** @returns {boolean} se o documento (por `documento_logico_id`) já está favoritado pelo usuário atual */
  const isFavorito = useCallback((documentoLogicoId) => {
    if (!documentoLogicoId) return false;
    return favoritos.some((f) => f.documento_logico_id === documentoLogicoId);
  }, [favoritos]);

  /** Alterna o favorito do documento — favorita se não estava, desfavorita se já estava. */
  const alternarFavorito = useCallback(async (documentoLogicoId) => {
    if (!usuarioId || !documentoLogicoId) return;
    setErro(null);
    try {
      const existente = favoritos.find((f) => f.documento_logico_id === documentoLogicoId);
      if (existente) {
        await documentCenterService.desmarcarFavorito(existente.id);
      } else {
        await documentCenterService.marcarFavorito(usuarioId, documentoLogicoId);
      }
      await carregar();
    } catch (e) {
      setErro(e);
      throw e;
    }
  }, [usuarioId, favoritos, carregar]);

  return { favoritos, loading, erro, isFavorito, alternarFavorito, recarregar: carregar };
}

export default useDocumentFavoritos;
