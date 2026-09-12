import React, { useState } from 'react';
import { Tag as TagIcon, Loader2, Info, AlertTriangle, Plus } from 'lucide-react';
// Wave 2 — Card, Chip, Input e Button do Design System.
//
// A tag removível vira `Chip`, que é literalmente a forma que o Cap. 7
// reserva para "conteúdo removível": o botão de remoção e seu rótulo
// acessível deixam de ser escritos à mão aqui.
import { Button, Card, Chip, Input, Alert, AlertTitle, AlertDescription } from '@/design-system';
import { useDocumentTags } from '@/hooks/useDocumentTags';

/**
 * DocumentCenterTagsEditor.jsx — Tags do documento
 * (Sprint Técnico 2 · B-10 — Incremento 5, Plano Técnico de Implementação ·
 * Document Center; BPS §4 "Tags: rótulos livres do usuário").
 *
 * Responsabilidade: exibir e editar as Tags do Documento Lógico do
 * documento selecionado. Componente por responsabilidade única — mesmo
 * padrão de `DocumentCenterHistoricoPanel.jsx`/`DocumentCenterExportBar.jsx`
 * (um artefato por auditoria/incremento, nunca acumulado num componente
 * congelado existente).
 *
 * Usa exclusivamente `useDocumentTags` (hook, Incremento 4) — nenhuma
 * chamada própria a `documentCenterService`/PocketBase aqui.
 *
 * Documentos sem `documento_logico_id` (pré-existentes antes do backfill,
 * migration 146, ou documentos futuros gerados antes do write-path ser
 * atualizado — fora do escopo estrutural de B-10) não têm onde persistir
 * tags: o componente disclosa isso explicitamente (Alert), nunca simula
 * tags para esse caso — mesmo padrão já usado em
 * `DocumentCenterHistoricoPanel.jsx` para a cadeia de versões.
 *
 * CORREÇÃO (2026-07-24, pós-entrega — usuário em dúvida se precisava
 * apertar Enter para adicionar uma tag, ou se faltava um botão de salvar):
 * o campo só aceitava Enter, sem nenhum controle visível para confirmar —
 * a ação existia, mas não era descobrível. Adicionado um botão "Adicionar"
 * explícito ao lado do campo (desabilitado quando o campo está vazio ou já
 * salvando); Enter continua funcionando também, como atalho, sem nenhuma
 * mudança de comportamento — só ficou visível.
 *
 * @param {string|null} documentoLogicoId - `documento.documento_logico_id` do registro selecionado
 */
export function DocumentCenterTagsEditor({ documentoLogicoId }) {
  const { tags, loading, erro, atualizarTags } = useDocumentTags(documentoLogicoId);
  const [novaTag, setNovaTag] = useState('');
  const [salvando, setSalvando] = useState(false);

  if (!documentoLogicoId) {
    return (
      <Card className="p-4">
        <Alert>
          <Info className="h-4 w-4" />
          <AlertTitle>Tags — indisponíveis para este documento</AlertTitle>
          <AlertDescription className="text-xs">
            Este documento ainda não possui um Documento Lógico vinculado — não há onde persistir tags.
            Isso pode ocorrer em três cenários: o documento é anterior ao Document Center (Sprint Técnico 2 · B-10);
            foi gerado depois da estrutura existir, mas antes de a geração vincular automaticamente um Documento
            Lógico; ou, por outro motivo, nunca chegou a ser vinculado. Não simulado.
          </AlertDescription>
        </Alert>
      </Card>
    );
  }

  const adicionarTag = async () => {
    const valor = novaTag.trim();
    if (!valor || tags.includes(valor)) { setNovaTag(''); return; }
    setSalvando(true);
    try {
      await atualizarTags([...tags, valor]);
      setNovaTag('');
    } finally {
      setSalvando(false);
    }
  };

  const removerTag = async (tag) => {
    setSalvando(true);
    try {
      await atualizarTags(tags.filter((t) => t !== tag));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card className="p-4 space-y-2.5">
      <div className="flex items-center gap-2 text-sm font-medium">
        <TagIcon className="h-4 w-4" /> Tags
        {(loading || salvando) && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
      </div>

      {erro && (
        <Alert tone="critical">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Falha ao carregar/atualizar tags</AlertTitle>
          <AlertDescription className="text-xs break-all">{erro.message || String(erro)}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-1.5">
        {tags.length === 0 && !loading && (
          <span className="text-xs text-muted-foreground italic">Nenhuma tag ainda.</span>
        )}
        {tags.map((tag) => (
          <Chip
            key={tag}
            onRemove={salvando ? undefined : () => removerTag(tag)}
            removeLabel={`Remover tag ${tag}`}
          >
            {tag}
          </Chip>
        ))}
      </div>

      <div className="flex gap-2">
        {/* `h-8` escrito à mão era a altura compacta do sistema — agora vem
            de `size="sm"` no campo e `size="compact"` no botão. */}
        <Input
          aria-label="Nova tag"
          size="sm"
          value={novaTag}
          onChange={(e) => setNovaTag(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionarTag(); } }}
          placeholder="Nova tag…"
          disabled={salvando}
          disabledReason="Aguarde o salvamento das tags para adicionar outra."
        />
        {/* HOTFIX — `secondary` NÃO é o equivalente do `secondary` legado.
            No legado ele é PREENCHIDO de teal (`--secondary: 175 78% 26%`);
            no Design System é branco com borda, por desenho (Cap. 3). Mapear
            um no outro deixou este botão branco, e o hover dele (neutral-50)
            é imperceptível sobre superfície branca. O equivalente visual do
            teal preenchido é `primary`. */}
        <Button
          type="button"
          size="compact"
          variant="primary"
          className="shrink-0"
          onClick={adicionarTag}
          disabled={salvando || !novaTag.trim()}
          disabledReason="Escreva o nome da tag para habilitar."
          iconStart={<Plus className="h-3.5 w-3.5" />}
        >
          Adicionar
        </Button>
      </div>
    </Card>
  );
}

export default DocumentCenterTagsEditor;
