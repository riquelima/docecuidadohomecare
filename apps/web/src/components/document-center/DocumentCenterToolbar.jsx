import React, { useState } from 'react';
import { Button, ExportButton } from '@/design-system';
import {
  Eye, Star, Share2, History, Trash2, Loader2, Info,
} from 'lucide-react';
import { toast } from 'sonner';
// UI Polish Program — Fase 1, Wave 1.1 (2026-07-30): AlertDialog reimplementado
// manualmente (com AlertDialogTrigger não-controlado) substituído por
// BaseConfirmDialog (C1) — padrão único para confirmações simples, agora com
// estado local controlado (`confirmExcluirAberto`).
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import { imprimirDocumentoPdf, baixarDocumentoPdf, exportarDocumentoWord } from '@/lib/documentExportService';
import { documentCenterService } from '@/services/documentCenterService';
import { useDocumentFavoritos } from '@/hooks/useDocumentFavoritos';

/**
 * DocumentCenterToolbar — barra de ações ÚNICA da Central de Documentos
 * (REDESIGN COMPLETO, 2026-07-24, a pedido explícito do usuário).
 *
 * Substitui `DocumentCenterExportBar.jsx` + o botão isolado "Ver Histórico"
 * (antes solto em `DocumentCenterPage.jsx`) + `DocumentCenterFavoritoButton.jsx`
 * (antes um card separado) por UMA ÚNICA barra, com os 8 botões pedidos
 * literalmente pelo usuário, todos alinhados na mesma linha:
 *
 *   Visualizar / Imprimir / Baixar PDF / Baixar Word / Favoritar /
 *   Compartilhar / Histórico / Excluir
 *
 * BUGS corrigidos nesta entrega (pedido explícito do usuário):
 *   - "botão PDF abrindo impressão": o botão antigo "PDF" chamava
 *     `imprimirDocumentoPdf` (abre o diálogo de impressão do navegador).
 *     Agora SEPARADOS de propósito — "Imprimir" continua chamando
 *     `imprimirDocumentoPdf` (abre impressão); "Baixar PDF" chama
 *     `exportarDocumentoPDF` (gera o PDF e baixa automaticamente, SEM
 *     diálogo de impressão, SEM Ctrl+P — nunca usado nesta função nem em
 *     nenhuma outra deste arquivo).
 *   - "botão Favoritar sem funcionamento": causa raiz era o bug de unwrap
 *     `.items` em `documentCenterService.js` (corrigido nesta mesma
 *     entrega) — este botão usa `useDocumentFavoritos` sem nenhuma lógica
 *     própria, então herda a correção automaticamente.
 *   - "botão Histórico cortado": antes vivia espremido numa coluna lateral
 *     de 380px; agora é um botão desta barra que abre
 *     `DocumentCenterHistoricoPanel` como `Sheet` de largura própria (ver
 *     `DocumentCenterPage.jsx`) — nunca mais cortado.
 *
 * "Excluir" (NOVO): opera em LOTE quando há seleção múltipla ativa
 * (`selectedIds`), ou no documento ativo do Preview quando não há. Sempre
 * com confirmação (`AlertDialog`) — nunca exclusão direta ao clique.
 *
 * CORREÇÃO (2026-07-24, pós-entrega): a primeira versão deste botão chamava
 * `documentCenterService.excluirDocumento` com exclusão FÍSICA
 * (`docsGerados.deletar()`). ADR-014 D-08 já proibia exclusão física a
 * partir de UI de negócio antes mesmo desta entrega ("SDP CUTOVER FINAL —
 * Etapa 3.3", 2026-07-22) — o mecanismo sancionado já era soft delete via
 * `lib/document-workflow/index.js` (`excluir()`, idempotente, grava
 * `estado_anterior_workflow`, reversível por `restaurar()`). Corrigido para
 * usar esse caminho (ver `documentCenterService.excluirDocumento`); o
 * documento passa para o estado `excluido` e some da listagem padrão, mas
 * não é apagado do banco. Não há ainda um botão "Restaurar" nesta tela — a
 * reversão, quando necessária, é feita chamando `restaurar()` fora da UI da
 * Central de Documentos (ou filtrando por "Tipo: Excluído" nos filtros para
 * localizar o documento).
 *
 * "Compartilhar" (NOVO): gera um link profundo
 * (`/documentos-central/todos?doc=<id>`) que `DocumentCenterPage.jsx` lê ao
 * montar para pré-selecionar o documento — não é decorativo, o link
 * realmente abre o documento certo para quem o recebe. Usa a Web Share API
 * quando disponível (mobile/alguns desktops); no navegador comum, copia o
 * link para a área de transferência.
 *
 * "Propriedades" — um 9º botão, deliberadamente separado visualmente dos 8
 * pedidos (grupo à direita, com um divisor) — a especificação do usuário
 * pede a barra com exatamente esses 8 nomes, mas também pede, como item
 * PRÓPRIO e distinto, um "painel de Propriedades do documento". Sem
 * nenhuma menção de onde esse painel deveria ser aberto, este é o local
 * mais natural (ação sobre o documento ativo, mesma barra) — mantendo os
 * 8 botões pedidos intactos e visualmente agrupados como pedido. Embute
 * `DocumentCenterTagsEditor` — é também o único caminho para editar Tags
 * nesta entrega (tooltip explícito no botão, ver abaixo, depois de reportado
 * pelo usuário como "não encontrei mais a opção de tag").
 *
 * CORREÇÃO (2026-07-24, pós-entrega — mesmo relato do usuário acima):
 * todos os botões de alvo único (Visualizar/Imprimir/Baixar PDF/Baixar
 * Word/Favoritar/Compartilhar/Histórico/Propriedades — todos exceto
 * "Excluir", o único de fato em lote) usavam `semAlvo`
 * (`!operandoEmLote && !documento`) para habilitar/desabilitar. Isso os
 * habilitava incorretamente quando havia uma seleção múltipla ativa
 * (checkboxes marcados) MAS nenhum documento aberto no Preview — clicar
 * neles então não fazia nada visível (ex.: "Propriedades" abria a Sheet com
 * `documento: null`, que não renderiza nada — a causa mais provável do
 * relato "não encontrei mais a opção de tag": o usuário provavelmente
 * marcou checkboxes sem clicar para abrir o Preview). Corrigido: esses
 * botões agora usam `semDocumentoAtivo` (`!documento`, sem depender de
 * `selectedIds`); só "Excluir" continua usando `semAlvo`, já que é
 * genuinamente capaz de operar em lote.
 *
 * BARRA FIXA NO TOPO (2026-07-24, pedido explícito do usuário, decisão
 * tomada junto com ele — ver "BARRA DE FILTROS + TOOLBAR FIXAS NO TOPO" em
 * `DocumentCenterPage.jsx`): esta barra deixou de viver entre Lista e
 * Preview e passou a ficar fixa (`sticky`) logo abaixo dos Filtros — motivo:
 * numa lista longa, rolar para ver documentos mais abaixo também rolava
 * esta barra para fora da tela, deixando "Visualizar" inalcançável sem
 * antes rolar de volta manualmente ("não sei aplicação dele" — o usuário
 * não conseguia nem perceber a utilidade do botão nesse estado). Nenhuma
 * mudança de lógica AQUI — o componente continua idêntico, só passou a
 * ser renderizado num local diferente (`DocumentCenterPage.jsx`).
 * `handleVisualizar` (abaixo) também passou a funcionar melhor: o Preview
 * agora declara `scrollMarginTop` (via `style`, prop repassada por
 * `DocumentCenterPage.jsx`) igual à altura real desta barra fixa —
 * `scrollIntoView` nativo do navegador respeita esse `scroll-margin-top`
 * automaticamente, então o Preview para de aparecer "pela metade",
 * escondido atrás da barra.
 *
 * DS-022 HOTFIX 1 (2026-08-03, mandato explícito do PO — "Documentos
 * Gerados não segue mais o padrão visual do sistema... existe um
 * wrapper/container legado envolvendo praticamente toda a página"): o
 * `<Card>` que envolvia esta barra foi removido. Nenhuma outra página do
 * sistema (Contratos/Competências/Saúde do Sistema/Pendências — todas
 * auditadas nesta Wave) coloca sua barra de ações dentro de um Card
 * flutuante no corpo da página; todas usam o slot `headerActions`/
 * `ActionBar` do cabeçalho para isso. Esta barra é a única exceção — e
 * como precisa continuar exatamente aqui (fixa, `sticky`, logo abaixo dos
 * Filtros — ver decisão de 24/07 acima, fora do escopo deste hotfix, que
 * é proibido de tocar `sticky`/comportamento), a correção foi remover
 * apenas a MOLDURA (border/raio/fundo do Card), não a barra em si: agora
 * renderiza como uma fileira solta de botões, igual a qualquer outra
 * barra de ações fora do cabeçalho no resto do sistema. Nenhum botão,
 * handler, estado, `disabled`, ordem ou rótulo foi alterado — só o
 * `<Card><Card.Body>` que envolvia tudo virou um `<div>` simples com a
 * mesma classe de layout (`flex flex-wrap items-center gap-1.5`).
 *
 * @param {Object|null} documento - documento ATIVO (Preview)
 * @param {Set<string>} [selectedIds] - seleção múltipla (marcada ao clicar na linha da lista, ver `DocumentCenterList.jsx`)
 * @param {Function} [onAbrirHistorico]
 * @param {Function} [onAbrirPropriedades]
 * @param {Function} [onExcluirConcluido] - chamado após exclusão (refetch/limpar seleção)
 */
export function DocumentCenterToolbar({ documento, selectedIds, onAbrirHistorico, onAbrirPropriedades, onExcluirConcluido }) {
  const [exportandoPdf, setExportandoPdf] = useState(false);
  const [imprimindo, setImprimindo] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [confirmExcluirAberto, setConfirmExcluirAberto] = useState(false);
  const { isFavorito, alternarFavorito, loading: carregandoFavoritos } = useDocumentFavoritos();

  const qtdSelecionados = selectedIds?.size || 0;
  const operandoEmLote = qtdSelecionados > 0;
  const semAlvo = !operandoEmLote && !documento;
  // CORREÇÃO (2026-07-24, pós-entrega, ver cabeçalho do arquivo): condição
  // própria para os botões de alvo único — não devem habilitar por causa de
  // uma seleção múltipla (`selectedIds`) sem documento ativo no Preview.
  const semDocumentoAtivo = !documento;

  const handleVisualizar = () => {
    document.getElementById('document-center-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleImprimir = async () => {
    if (!documento) return;
    setImprimindo(true);
    try {
      await imprimirDocumentoPdf(documento, `${documento.titulo || 'documento'}.pdf`);
    } catch (err) {
      console.error('[DocumentCenterToolbar] imprimir:', err);
      toast.error('Erro ao abrir a impressão.');
    } finally {
      setImprimindo(false);
    }
  };

  const handleBaixarPdf = async () => {
    if (!documento) return;
    setExportandoPdf(true);
    try {
      // SDP-PO-013 (rodada 14 do PO): para documentos da SDP, "Baixar PDF"
      // entrega a composição paginada CANÔNICA (mesma do Preview/Imprimir)
      // pelo diálogo do navegador — o raster html2canvas (que cortava o
      // título e a borda direita em todos os PDFs das rodadas 10-14) fica
      // restrito a documentos legados sem snapshot. Ver a nota de decisão
      // em documentExportService.baixarDocumentoPdf (precedência da ordem
      // mais recente do PO sobre a regra "Baixar PDF ≠ Imprimir").
      // SDP-PO-013 rodada 15: download DIRETO (regra original do PO
      // reafirmada) da composição canônica paginada — ver baixarDocumentoPdf.
      await baixarDocumentoPdf(documento, `${documento.titulo || 'documento'}.pdf`);
      toast.success('PDF baixado.');
    } catch (err) {
      console.error('[DocumentCenterToolbar] baixarPdf:', err);
      toast.error('Erro ao gerar o PDF.');
    } finally {
      setExportandoPdf(false);
    }
  };

  const handleBaixarWord = async () => {
    if (!documento) return;
    try {
      await exportarDocumentoWord(documento, `${documento.titulo || 'documento'}.docx`);
    } catch (err) {
      console.error('[DocumentCenterToolbar] baixarWord:', err);
      toast.error('Erro ao gerar o arquivo do Word.');
    }
  };

  const handleFavoritar = () => {
    if (!documento?.documento_logico_id) return;
    alternarFavorito(documento.documento_logico_id).catch((err) => {
      console.error('[DocumentCenterToolbar] favoritar:', err);
      toast.error('Erro ao favoritar o documento.');
    });
  };

  const handleCompartilhar = async () => {
    if (!documento) return;
    const url = `${window.location.origin}/documentos-central/todos?doc=${documento.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: documento.titulo || 'Documento', url });
        return;
      }
    } catch {
      // usuário cancelou o compartilhamento nativo — cai para o clipboard abaixo
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link do documento copiado.');
    } catch {
      toast.error('Não foi possível copiar o link.');
    }
  };

  const handleExcluir = async () => {
    setExcluindo(true);
    try {
      const ids = operandoEmLote ? Array.from(selectedIds) : (documento ? [documento.id] : []);
      for (const id of ids) {
        // eslint-disable-next-line no-await-in-loop
        await documentCenterService.excluirDocumento(id);
      }
      toast.success(ids.length > 1 ? `${ids.length} documentos excluídos.` : 'Documento excluído.');
      onExcluirConcluido?.();
      setConfirmExcluirAberto(false);
    } catch (err) {
      console.error('[DocumentCenterToolbar] excluir:', err);
      toast.error('Erro ao excluir.');
    } finally {
      setExcluindo(false);
    }
  };

  const favoritado = documento ? isFavorito(documento.documento_logico_id) : false;

  return (
    <div className="flex flex-wrap items-center gap-1.5 py-2">
      <Button variant="ghost" size="compact" disabled={semDocumentoAtivo} onClick={handleVisualizar}>
        <Eye className="h-4 w-4" /> <span className="hidden sm:inline">Visualizar</span>
      </Button>
      {/* PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (2026-08-01, a
          pedido do usuário): os 3 botões de exportação desta toolbar
          (Imprimir/Baixar PDF/Baixar Word — os outros 5 não são ações de
          exportação, continuam `Button` comum) migraram para
          `<ExportButton>`, com `variant="ghost" size="compact"` para
          manter a MESMA altura/densidade dos outros 5 botões da fileira
          (ver nota de `ExportButton.docs.md` — essa é justamente a
          exceção documentada para toolbars já existentes). Os estados de
          loading (`imprimindo`/`exportandoPdf`) trocam do `Loader2`
          manual para a prop oficial `loading` do Button/ExportButton —
          mesmo resultado visual (spinner substitui o ícone), mecanismo
          único em vez de reimplementado por botão. "Imprimir" continua
          semanticamente distinto de "Baixar PDF" (regra de negócio
          explícita do usuário — nunca usar Ctrl+P para exportar PDF, ver
          cabeçalho do arquivo) — tipos `print`/`pdf` diferentes, nunca
          unificados. */}
      <ExportButton
        type="print"
        label="Imprimir"
        variant="ghost"
        size="compact"
        disabled={semDocumentoAtivo}
        loading={imprimindo}
        loadingLabel="Imprimindo…"
        onClick={handleImprimir}
      />
      <ExportButton
        type="pdf"
        label="Baixar PDF"
        variant="ghost"
        size="compact"
        disabled={semDocumentoAtivo}
        loading={exportandoPdf}
        loadingLabel="Baixando PDF…"
        onClick={handleBaixarPdf}
      />
      <ExportButton
        type="word"
        label="Baixar Word"
        variant="ghost"
        size="compact"
        disabled={semDocumentoAtivo}
        onClick={handleBaixarWord}
      />
      <Button
        variant="ghost"
        size="compact"
        disabled={semDocumentoAtivo || !documento?.documento_logico_id || carregandoFavoritos}
        onClick={handleFavoritar}
      >
        <Star className={`h-4 w-4 ${favoritado ? 'fill-current text-amber-500' : ''}`} />
        <span className="hidden sm:inline">{favoritado ? 'Favoritado' : 'Favoritar'}</span>
      </Button>
      <Button variant="ghost" size="compact" disabled={semDocumentoAtivo} onClick={handleCompartilhar}>
        <Share2 className="h-4 w-4" /> <span className="hidden sm:inline">Compartilhar</span>
      </Button>
      <Button variant="ghost" size="compact" disabled={semDocumentoAtivo} onClick={() => onAbrirHistorico?.()}>
        <History className="h-4 w-4" /> <span className="hidden sm:inline">Histórico</span>
      </Button>

      <Button
        variant="ghost"
        size="compact"
        className="text-destructive hover:text-destructive"
        disabled={semAlvo || excluindo}
        onClick={() => setConfirmExcluirAberto(true)}
      >
        {excluindo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        <span className="hidden sm:inline">Excluir{operandoEmLote ? ` (${qtdSelecionados})` : ''}</span>
      </Button>
      <BaseConfirmDialog
        isOpen={confirmExcluirAberto}
        onClose={() => setConfirmExcluirAberto(false)}
        onConfirm={handleExcluir}
        title={operandoEmLote ? `Excluir ${qtdSelecionados} documentos?` : 'Excluir documento?'}
        description={`${operandoEmLote ? 'Os documentos selecionados serão movidos' : `"${documento?.titulo || ''}" será movido`} para Excluídos e deixará de aparecer na listagem padrão. O documento não é apagado do banco de dados.`}
        confirmLabel="Excluir"
        loadingLabel="Excluindo..."
        loading={excluindo}
        variant="destructive"
      />

      <span className="w-px self-stretch bg-border mx-1" aria-hidden="true" />
      <Button
        variant="ghost"
        size="compact"
        disabled={semDocumentoAtivo}
        onClick={() => onAbrirPropriedades?.()}
        title="Propriedades, tags e favorito do documento"
      >
        <Info className="h-4 w-4" /> <span className="hidden sm:inline">Propriedades</span>
      </Button>
    </div>
  );
}

export default DocumentCenterToolbar;
