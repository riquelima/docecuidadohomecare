/**
 * DEPRECADO (REDESIGN Central de Documentos, 2026-07-24): a ação Favoritar
 * agora vive dentro de `DocumentCenterToolbar.jsx` (barra única) e também
 * como estrela clicável por linha em `DocumentCenterList.jsx`.
 * `DocumentCenterPage.jsx` não importa mais este arquivo. Mantido no
 * repositório (não apagado) por precaução — nenhum outro arquivo o importa
 * (confirmado por busca antes desta entrega); pode ser removido com
 * segurança numa limpeza futura. A lógica (`useDocumentFavoritos`) em si
 * continua correta e compartilhada — só este wrapper de botão isolado
 * ficou sem consumidor.
 */
import React from 'react';
import { Star } from 'lucide-react';
// Wave 2 — Button do Design System.
import { Button } from '@/design-system';
import { useDocumentFavoritos } from '@/hooks/useDocumentFavoritos';

/**
 * DocumentCenterFavoritoButton.jsx — Alternar favorito do documento
 * (Sprint Técnico 2 · B-10 — Incremento 6, Plano Técnico de Implementação ·
 * Document Center; BPS §4 "Favoritos: marcação usuário×documento").
 *
 * Responsabilidade única: alternar (favoritar/desfavoritar) o documento
 * selecionado para o usuário autenticado. Usa exclusivamente
 * `useDocumentFavoritos` (hook, Incremento 4) — nenhuma chamada própria a
 * `documentCenterService`/PocketBase aqui.
 *
 * Documentos sem `documento_logico_id` (mesma situação disclosed já tratada
 * em `DocumentCenterTagsEditor.jsx`) não podem ser favoritados — botão
 * desabilitado nesse caso, nunca um favorito simulado.
 *
 * @param {string|null} documentoLogicoId - `documento.documento_logico_id` do registro selecionado
 */
export function DocumentCenterFavoritoButton({ documentoLogicoId }) {
  const { loading, isFavorito, alternarFavorito } = useDocumentFavoritos();

  const favoritado = isFavorito(documentoLogicoId);
  const desabilitado = !documentoLogicoId || loading;

  return (
    <Button
      variant="outline"
      size="compact"
      className="shrink-0"
      disabled={desabilitado}
      // O motivo do bloqueio sai de `title` (que leitor de tela não anuncia)
      // e vira texto associado pelo próprio componente.
      disabledReason={
        !documentoLogicoId
          ? 'Documento sem Documento Lógico vinculado — favoritar indisponível (documento anterior ao Document Center, gerado antes do vínculo automático existir, ou não vinculado por outro motivo)'
          : undefined
      }
      loading={loading}
      loadingLabel="Salvando"
      onClick={() => alternarFavorito(documentoLogicoId)}
      iconStart={<Star className={`h-4 w-4 ${favoritado ? 'fill-current' : ''}`} />}
    >
      {favoritado ? 'Favoritado' : 'Favoritar'}
    </Button>
  );
}

export default DocumentCenterFavoritoButton;
