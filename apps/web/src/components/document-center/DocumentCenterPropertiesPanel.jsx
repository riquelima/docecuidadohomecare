import React from 'react';
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription,
} from '@/components/ui/sheet';
import { Badge } from '@/design-system';
import { Star } from 'lucide-react';
import { formatDateTime, formatFileSize } from '@/lib/formatters';
// CORREÇÃO (2026-07-24, pós-entrega): `documentEngineService.js` não existe
// mais (removido na "SDP CUTOVER FINAL — Etapa 3.3", 2026-07-22, antes
// desta sessão) — ver mesma correção/nota em `DocumentCenterFilters.jsx`.
import { ESTADOS_METADATA as WORKFLOW_ESTADOS } from '@/lib/document-workflow/index.js';
import { useDocumentFavoritos } from '@/hooks/useDocumentFavoritos';
import DocumentCenterTagsEditor from '@/components/document-center/DocumentCenterTagsEditor';

// Wave 6 (Fase 1) — mapeamento mecânico cor→tone de ESTADOS_METADATA (9
// estados, `document-workflow/index.js`). Vocabulário próprio, distinto do
// de WORKFLOW_ESTADOS_ANEXO (7 estados) — fusão é Fase 2, pendente
// validação de negócio.
const TOM_ESTADO_DOCUMENTO = {
  muted: 'neutral',
  blue: 'info',
  amber: 'attention',
  emerald: 'positive',
  violet: 'info',
  slate: 'neutral',
  red: 'critical',
};

/**
 * DocumentCenterPropertiesPanel — Painel de Propriedades do documento
 * (NOVO, REDESIGN COMPLETO 2026-07-24, a pedido explícito do usuário —
 * "PROPRIEDADES: Criar painel de propriedades do documento", com a lista
 * exata de campos pedida: nome, categoria, modelo, versão, autor, criado,
 * atualizado, páginas, tamanho, tags, favoritos).
 *
 * Implementado como `Sheet` (painel lateral deslizante) em vez de mais um
 * Card fixo na coluna — a Central de Documentos deixou de ter uma "coluna
 * lateral" nesta mesma entrega (requisito "LAYOUT: eliminar o painel
 * lateral atual"), então um painel só aparece quando pedido (botão
 * "Propriedades" da toolbar), sem competir por espaço com Lista/Preview.
 *
 * Embute `DocumentCenterTagsEditor` (componente já existente, funcional,
 * não alterado) — edição de tags acontece aqui, não mais sempre visível
 * numa coluna lateral.
 *
 * "Tamanho": mesma técnica e mesma ressalva de precisão de
 * `DocumentCenterList.jsx` (calculado no cliente a partir do HTML, nunca
 * simulado) — repetido aqui porque o Painel de Propriedades é uma leitura
 * independente, não deve depender de a linha correspondente ainda estar
 * montada na lista.
 *
 * CORREÇÃO (2026-07-24, pós-entrega — reportado pelo usuário com prints:
 * Preview mostrando "Página 1 de ~2" e Propriedades mostrando "~8" páginas
 * para o MESMO documento): "Páginas" aqui usava uma heurística própria por
 * contagem de caracteres (a mesma, historicamente imprecisa, já removida da
 * coluna da lista por esse motivo — ver `DocumentCenterList.jsx`), diferente
 * da estimativa do `DocumentCenterPreviewPanel.jsx` (medição real da altura
 * renderizada do conteúdo, mais fiel). Duas fontes de verdade divergentes
 * para o mesmo número. Fix: `totalPaginasEstimado` — o Preview já está
 * montado sempre que este painel pode ser aberto (mesmo `documento`
 * selecionado em `DocumentCenterPage.jsx`) e repassa sua contagem via
 * `onTotalPaginasChange`; este componente passou a exibir esse MESMO
 * número, em vez de recalcular um diferente. Fallback (heurística por
 * caracteres) mantido só para o instante entre abrir o painel e o Preview
 * terminar de medir — nunca deveria aparecer na prática.
 *
 * Depois de as duas contagens baterem, o usuário pediu para tirar também o
 * símbolo "~" (aproximadamente) da exibição — feito aqui e no Preview. A
 * contagem continua sendo uma estimativa por baixo dos panos (sem motor de
 * paginação real, ver `DocumentCenterPreviewPanel.jsx`), só deixou de
 * anunciar isso visualmente.
 *
 * @param {Object|null} documento
 * @param {boolean} aberto
 * @param {Function} onFechar
 * @param {number|null} [totalPaginasEstimado] - contagem repassada pelo
 *   `DocumentCenterPreviewPanel.jsx` (ver correção acima).
 */
export function DocumentCenterPropertiesPanel({ documento, aberto, onFechar, totalPaginasEstimado }) {
  const { isFavorito } = useDocumentFavoritos();

  if (!documento) return null;

  const html = documento.conteudo_gerado || '';
  const bytes = typeof Blob !== 'undefined' ? new Blob([html]).size : html.length;
  const paginas = totalPaginasEstimado
    ?? Math.max(1, Math.ceil(html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().length / 2800));
  const estadoInfo = WORKFLOW_ESTADOS[documento.status];
  const favoritado = isFavorito(documento.documento_logico_id);

  return (
    <Sheet open={aberto} onOpenChange={(v) => { if (!v) onFechar?.(); }}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="truncate">{documento.titulo}</SheetTitle>
          <SheetDescription>Propriedades do documento</SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-4 text-sm">
          <PropriedadeLinha label="Nome">{documento.titulo || '—'}</PropriedadeLinha>
          <PropriedadeLinha label="Categoria">{documento.categoria_documento || '—'}</PropriedadeLinha>
          <PropriedadeLinha label="Modelo">{documento.template_nome_snapshot || '—'}</PropriedadeLinha>
          <PropriedadeLinha label="Versão">v{documento.versao ?? 1}</PropriedadeLinha>
          <PropriedadeLinha label="Autor">{documento.gerado_por || '—'}</PropriedadeLinha>
          <PropriedadeLinha label="Status">
            {estadoInfo ? <Badge tone={TOM_ESTADO_DOCUMENTO[estadoInfo.cor] || 'neutral'}>{estadoInfo.label}</Badge> : (documento.status || '—')}
          </PropriedadeLinha>
          <PropriedadeLinha label="Criado em">{formatDateTime(documento.created)}</PropriedadeLinha>
          <PropriedadeLinha label="Atualizado em">{formatDateTime(documento.updated)}</PropriedadeLinha>
          <PropriedadeLinha label="Páginas">{paginas}</PropriedadeLinha>
          <PropriedadeLinha label="Tamanho">{formatFileSize(bytes)}</PropriedadeLinha>
          <PropriedadeLinha label="Favorito">
            <span className="inline-flex items-center gap-1">
              <Star className={`h-3.5 w-3.5 ${favoritado ? 'fill-current text-amber-500' : 'text-muted-foreground'}`} />
              {favoritado ? 'Sim' : 'Não'}
            </span>
          </PropriedadeLinha>

          <div className="pt-2 border-t">
            <p className="text-xs font-medium text-muted-foreground mb-2">Tags</p>
            <DocumentCenterTagsEditor documentoLogicoId={documento.documento_logico_id} />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function PropriedadeLinha({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-right font-medium min-w-0 truncate">{children}</span>
    </div>
  );
}

export default DocumentCenterPropertiesPanel;
