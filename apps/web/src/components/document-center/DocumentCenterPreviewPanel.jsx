import React, { useEffect, useRef, useState, useLayoutEffect, useCallback } from 'react';
// Wave 2 — Card e Button do Design System. Os botões de ícone já eram 32px
// escritos à mão (`h-8 w-8`): é exatamente o `size="icon"` do DS, então a
// sobrescrita some sem mudar um pixel.
// `Empty` migrado na Wave 10 (Data Entry Avançado, consolidação de imports).
import { Button, Card, Empty } from '@/design-system';
import {
  FileSearch, ZoomIn, ZoomOut, ChevronLeft, ChevronRight, Maximize2, StretchHorizontal,
} from 'lucide-react';
import { formatDate } from '@/lib/formatters';

// Geometria de página (A4 @ 96dpi, mesma convenção usada pelo Print Engine
// da SDP — `12_PRINT_ENGINE.md`, formato A4/210×297mm) — usada SOMENTE para
// dar ao preview a PROPORÇÃO de uma folha real e estimar quebras de página
// por altura; não é o compositor paginado real (`comporImpressao`), que
// continua sendo a única fonte de verdade para impressão/PDF vetorial
// (ver `documentExportService.imprimirDocumentoPdf`). Este preview é uma
// aproximação de LEITURA em tela — o mesmo tipo de estimativa que
// Google Docs/Word Online mostram antes de finalizar o layout real.
const PAGINA_LARGURA_PX = 794; // 210mm @ 96dpi
const PAGINA_ALTURA_PX = 1123; // 297mm @ 96dpi

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 2.5;
const ZOOM_PASSO = 0.1;

/**
 * DocumentCenterPreviewPanel — visualizador profissional da Central de
 * Documentos (REDESIGN COMPLETO, 2026-07-24, a pedido explícito do
 * usuário — "PREVIEW: Implementar visualizador profissional... permitir
 * leitura real do documento").
 *
 * Substitui o preview anterior (um `<div>` de altura fixa com scroll
 * simples, sem zoom/paginação) por um visualizador com:
 *   - zoom + / zoom − (`ZOOM_PASSO` = 10%, limites `ZOOM_MIN`/`ZOOM_MAX`);
 *   - "Ajustar largura" (escala = largura útil do container / largura da
 *     página) e "Ajustar página" (também limita pela altura do container);
 *   - navegação entre páginas (estimada — ver `PAGINA_ALTURA_PX` acima —
 *     avança/recua exatamente 1 altura de página no scroll);
 *   - scroll livre (a navegação por página é um atalho sobre o mesmo
 *     scroll, nunca o substitui);
 *   - atualização automática ao trocar de documento: zoom/página resetam
 *     para o padrão (`useEffect` com dependência em `documento?.id`) e o
 *     conteúdo é remontado (React `key`), garantindo que nenhum estado de
 *     zoom/scroll de um documento "vaze" visualmente para o próximo.
 *
 * NÃO existe motor de paginação real client-side neste projeto (confirmado
 * em auditoria — nenhum PDF.js/react-pdf instalado; o único compositor
 * paginado real, `SDP.print`/`comporImpressao`, produz HTML com `@page`
 * CSS que só o NAVEGADOR pagina de fato durante impressão, nunca em tela).
 * Implementar um motor de layout page-accurate em tela é um projeto à
 * parte — fora do escopo desta entrega. A contagem de páginas aqui é
 * portanto uma ESTIMATIVA por altura de conteúdo renderizado (medida real
 * via `scrollHeight` do container, não por contagem de caracteres como na
 * coluna "Páginas" da lista) — mais precisa que a estimativa da lista, mas
 * ainda não pixel-perfect em relação ao PDF final.
 *
 * CORREÇÃO (2026-07-24, pós-entrega — reportado pelo usuário: "os botões de
 * visualizar e ajustar largura não estão funcionando bem" + "nas setas
 * quando movo de página ele demora para mudar"): dois bugs de condição de
 * corrida entre `useEffect`s, nenhum deles visível olhando um efeito
 * isoladamente:
 *
 *   1) "Ajustar largura" travado em 100% ao trocar de documento — o efeito
 *      de auto-reset (abaixo) fazia `setZoom(1)` diretamente, um valor
 *      FIXO, em vez de deixar `recalcularAjuste()` recalcular o zoom real
 *      para a largura do container atual. Como esse `useEffect` (não é
 *      `useLayoutEffect`) roda DEPOIS do `useLayoutEffect` que chama
 *      `recalcularAjuste()`, ele sobrescrevia o zoom correto com 100% fixo.
 *      Pior: se o modo já estava em "largura" (o padrão), `setModoAjuste
 *      ('largura')` era um no-op — sem mudança de estado, o
 *      `useLayoutEffect` dependente de `recalcularAjuste` nunca rodava de
 *      novo, então clicar em "Ajustar largura" (já selecionado) não tinha
 *      NENHUM efeito visível. Fix: parar de escrever em `zoom` aqui —
 *      `recalcularAjuste()` (já corretamente disparado por `documento?.id`
 *      via o `useLayoutEffect` existente) passa a ser a ÚNICA fonte de
 *      verdade para o zoom em modo de ajuste automático.
 *   2) Navegação por setas "lenta" — `irParaPagina` fazia `scrollTo({
 *      behavior: 'smooth' })` (animado, ~300-500ms) enquanto `handleScroll`
 *      recalculava `paginaAtual` a partir da posição de scroll A CADA
 *      evento `onScroll` disparado DURANTE a animação — o número exibido
 *      ficava "voltando" para a página de origem enquanto a animação ainda
 *      estava em trânsito, só assentando no valor certo quando o scroll
 *      terminava, lido como "demora para mudar". Fix: `navegandoRef`
 *      suprime a recalculagem de `handleScroll` enquanto uma navegação
 *      programática está em andamento (liberado pelo evento `scrollend`,
 *      com um `setTimeout` de segurança para navegadores sem suporte).
 *
 * CORREÇÃO (2026-07-24, pós-entrega — "o símbolo de aproximadamente (~)"
 * seguia aparecendo mesmo depois de as duas contagens (Preview/Propriedades)
 * passarem a bater, pedido explícito do usuário para tirar): removido só o
 * caractere "~" da exibição — a contagem em si continua sendo uma
 * ESTIMATIVA por altura (ver nota acima, sem motor de paginação real), só
 * deixou de anunciar isso visualmente por pedido do usuário.
 *
 * @param {Object|null} documento
 * @param {Function} [onFechar]
 * @param {Function} [onTotalPaginasChange] - notifica o total de páginas
 *   estimado (medição real por altura, ver nota abaixo) sempre que muda —
 *   permite que `DocumentCenterPage.jsx` repasse o MESMO número para
 *   `DocumentCenterPropertiesPanel.jsx` (ver correção lá: as duas telas
 *   mostravam contagens diferentes por usarem heurísticas diferentes).
 * @param {number} [scrollMarginTop] - reserva de espaço no topo deste
 *   painel para o `scrollIntoView` (botão "Visualizar" da Toolbar) nunca
 *   parar com o painel escondido atrás da barra fixa de Filtros/Toolbar —
 *   ver "BARRA DE FILTROS + TOOLBAR FIXAS NO TOPO" em `DocumentCenterPage.jsx`.
 */
export function DocumentCenterPreviewPanel({ documento, onFechar, onTotalPaginasChange, scrollMarginTop = 0 }) {
  const wrapperRef = useRef(null);
  const scrollRef = useRef(null);
  const contentRef = useRef(null);
  // Ver correção #2 no cabeçalho do arquivo — true enquanto uma navegação
  // por clique (setas) está em trânsito; suprime a recalculagem "passiva"
  // de `paginaAtual` pelo `onScroll` até o scroll assentar.
  const navegandoRef = useRef(false);
  const fallbackTimeoutRef = useRef(null);

  const [zoom, setZoom] = useState(1);
  const [modoAjuste, setModoAjuste] = useState('largura'); // 'largura' | 'pagina' | null (zoom manual)
  const [alturaNaturalPx, setAlturaNaturalPx] = useState(PAGINA_ALTURA_PX);
  const [paginaAtual, setPaginaAtual] = useState(1);
  // Estimativa de páginas — SEMPRE derivada da altura NATURAL (não afetada
  // por zoom, ver nota sobre `contentRef.scrollHeight`/transform abaixo).
  const totalPaginas = Math.max(1, Math.ceil(alturaNaturalPx / PAGINA_ALTURA_PX));

  // Repassa a contagem real para quem pedir (ver correção da inconsistência
  // de contagem no cabeçalho do arquivo) — só quando o NÚMERO muda de fato;
  // deliberadamente não depende de `onTotalPaginasChange` (o pai passa uma
  // função inline, recriada a cada render) para não disparar de novo à toa.
  useEffect(() => {
    onTotalPaginasChange?.(totalPaginas);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalPaginas]);

  // Auto-refresh ao trocar de documento (pedido explícito do usuário).
  // CORREÇÃO (ver cabeçalho do arquivo, bug #1): NÃO define `zoom`
  // diretamente aqui — `setModoAjuste('largura')` é suficiente; o
  // `useLayoutEffect` abaixo (disparado por `documento?.id`) recalcula o
  // zoom de verdade a partir da largura real do container.
  useEffect(() => {
    setModoAjuste('largura');
    setPaginaAtual(1);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [documento?.id]);

  const recalcularAjuste = useCallback(() => {
    if (!wrapperRef.current || !modoAjuste) return;
    const larguraDisponivel = wrapperRef.current.clientWidth - 32; // padding
    const alturaDisponivel = wrapperRef.current.clientHeight - 32;
    const escalaLargura = larguraDisponivel / PAGINA_LARGURA_PX;
    if (modoAjuste === 'largura') {
      setZoom(clamp(escalaLargura, ZOOM_MIN, ZOOM_MAX));
    } else if (modoAjuste === 'pagina') {
      const escalaAltura = alturaDisponivel / PAGINA_ALTURA_PX;
      setZoom(clamp(Math.min(escalaLargura, escalaAltura), ZOOM_MIN, ZOOM_MAX));
    }
  }, [modoAjuste]);

  useLayoutEffect(() => {
    recalcularAjuste();
  }, [recalcularAjuste, documento?.id]);

  useEffect(() => {
    if (!wrapperRef.current || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(() => recalcularAjuste());
    obs.observe(wrapperRef.current);
    return () => obs.disconnect();
  }, [recalcularAjuste]);

  // Mede a altura NATURAL (não-escalada) do conteúdo renderizado para
  // estimar o total de páginas — mais fiel que a estimativa por
  // caracteres da lista, mesma ressalva de precisão no cabeçalho do
  // arquivo. `scrollHeight` de um elemento NUNCA é afetado por
  // `transform: scale()` aplicado a ele ou a um ancestral (transform é
  // puramente uma transformação de pintura, não de layout) — por isso a
  // medição abaixo é estável independente do zoom atual, e só precisa
  // rodar de novo quando o DOCUMENTO muda (ou quando o próprio conteúdo
  // termina de montar/`onLoad` de imagens internas, aproximado aqui por
  // rodar 1x após o layout do documento atual).
  // SDP-PO-013: com o preview isolado num iframe, a altura natural vem do
  // DOCUMENTO INTERNO (contentDocument.scrollHeight), medida no onLoad do
  // iframe — `scrollHeight` do elemento <iframe> em si seria a altura da
  // moldura, não do conteúdo.
  const medirAlturaIframe = () => {
    const doc = contentRef.current?.contentDocument;
    const altura = doc?.documentElement?.scrollHeight || doc?.body?.scrollHeight;
    if (altura) setAlturaNaturalPx(altura);
  };
  useLayoutEffect(() => {
    setAlturaNaturalPx(PAGINA_ALTURA_PX); // reset até o onLoad medir de verdade
  }, [documento?.id]);

  const ajustarZoomManual = (delta) => {
    setModoAjuste(null);
    setZoom((z) => clamp(Math.round((z + delta) * 100) / 100, ZOOM_MIN, ZOOM_MAX));
  };

  // Ver correção #2 no cabeçalho do arquivo: marca `navegandoRef` enquanto
  // o scroll animado (`behavior: 'smooth'`) está em trânsito, para que
  // `handleScroll` não sobrescreva `paginaAtual` (já certo, definido logo
  // abaixo) com valores intermediários lidos durante a animação. Liberado
  // por `scrollend` (suportado nos navegadores evergreen atuais) OU, como
  // rede de segurança para navegadores sem suporte, por um timeout — o que
  // vier primeiro.
  const liberarNavegacao = () => {
    navegandoRef.current = false;
    if (fallbackTimeoutRef.current) {
      clearTimeout(fallbackTimeoutRef.current);
      fallbackTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener('scrollend', liberarNavegacao);
    return () => el.removeEventListener('scrollend', liberarNavegacao);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const irParaPagina = (n) => {
    const alvo = clamp(n, 1, totalPaginas);
    setPaginaAtual(alvo);
    if (!scrollRef.current) return;
    navegandoRef.current = true;
    if (fallbackTimeoutRef.current) clearTimeout(fallbackTimeoutRef.current);
    fallbackTimeoutRef.current = setTimeout(liberarNavegacao, 1200);
    scrollRef.current.scrollTo({ top: (alvo - 1) * PAGINA_ALTURA_PX * zoom, behavior: 'smooth' });
  };

  const handleScroll = () => {
    if (!scrollRef.current || navegandoRef.current) return;
    const pagina = Math.min(totalPaginas, Math.floor(scrollRef.current.scrollTop / (PAGINA_ALTURA_PX * zoom)) + 1);
    setPaginaAtual(pagina);
  };

  if (!documento) {
    return (
      <Card id="document-center-preview" style={{ scrollMarginTop }} className="h-full min-h-[420px] flex items-center justify-center p-6">
        <Empty
          icon={<FileSearch />}
          title="Nenhum documento selecionado"
          description="Selecione um documento na lista acima para visualizar seu conteúdo."
        />
      </Card>
    );
  }

  return (
    <Card id="document-center-preview" style={{ scrollMarginTop }} className="flex flex-col h-[calc(100vh-260px)] min-h-[480px] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
        <div className="min-w-0">
          <p className="font-medium truncate">{documento.titulo}</p>
          <p className="text-xs text-muted-foreground truncate">
            {documento.status} · Criado em {formatDate(documento.created)} · Gerado por {documento.gerado_por || '—'}
          </p>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          <Button variant="outline" size="icon" onClick={() => ajustarZoomManual(-ZOOM_PASSO)} aria-label="Reduzir zoom">
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="text-xs text-muted-foreground w-11 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
          <Button variant="outline" size="icon" onClick={() => ajustarZoomManual(ZOOM_PASSO)} aria-label="Aumentar zoom">
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            variant={modoAjuste === 'largura' ? 'primary' : 'outline'}
            size="icon"
            onClick={() => setModoAjuste('largura')}
            aria-label="Ajustar à largura"
            title="Ajustar à largura"
          >
            <StretchHorizontal className="h-4 w-4" />
          </Button>
          <Button
            variant={modoAjuste === 'pagina' ? 'primary' : 'outline'}
            size="icon"
            onClick={() => setModoAjuste('pagina')}
            aria-label="Ajustar à página"
            title="Ajustar à página"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
          <span className="w-px h-5 bg-border mx-1" aria-hidden="true" />
          <Button variant="outline" size="icon" onClick={() => irParaPagina(paginaAtual - 1)} disabled={paginaAtual <= 1} aria-label="Página anterior">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-xs text-muted-foreground whitespace-nowrap tabular-nums">Página {paginaAtual} de {totalPaginas}</span>
          <Button variant="outline" size="icon" onClick={() => irParaPagina(paginaAtual + 1)} disabled={paginaAtual >= totalPaginas} aria-label="Próxima página">
            <ChevronRight className="h-4 w-4" />
          </Button>
          {onFechar && (
            <Button variant="ghost" size="compact" onClick={onFechar} className="ml-1">Fechar</Button>
          )}
        </div>
      </div>

      <div ref={wrapperRef} className="flex-1 min-h-0 overflow-hidden bg-muted/30">
        <div ref={scrollRef} onScroll={handleScroll} className="h-full overflow-y-auto py-6">
          {/*
            Duas camadas deliberadas — `transform: scale()` NÃO reserva
            espaço de layout (é só pintura): sem a camada externa com
            largura/altura explícitas em px JÁ multiplicadas por `zoom`,
            o container de scroll mediria o box NÃO escalado, causando
            sobreposição/corte do conteúdo em zoom > 100% e espaço vazio
            sobrando em zoom < 100% — exatamente a classe de bug "preview
            distorcido" reportada pelo usuário. A camada externa reserva o
            espaço visual correto; a interna aplica o `scale` a partir do
            canto superior esquerdo (`transformOrigin: top left`), preenchendo
            exatamente esse espaço reservado.
          */}
          <div
            style={{
              width: PAGINA_LARGURA_PX * zoom,
              height: alturaNaturalPx * zoom,
              margin: '0 auto',
              position: 'relative',
            }}
          >
            <div style={{ width: PAGINA_LARGURA_PX, transform: `scale(${zoom})`, transformOrigin: 'top left' }}>
              {/* SDP-PO-013 (auditoria de pipelines, 13/08/2026): o conteúdo
                  gerado é um DOCUMENTO HTML COMPLETO da SDP (com <style>
                  próprio). Injetá-lo via dangerouslySetInnerHTML fazia o
                  parser içar esse <style> para o documento da APLICAÇÃO —
                  as regras `.doc-*` passavam a valer globalmente e as
                  classes `prose`/`p-8` do container competiam com a folha
                  estrutural da SDP (preview ≠ documento real). O iframe
                  isola o documento no seu próprio contexto de estilo —
                  exatamente como o Preview da Proposta já fazia. */}
              <iframe
                ref={contentRef}
                key={documento.id}
                title={documento.titulo || 'Documento'}
                sandbox="allow-same-origin"
                onLoad={medirAlturaIframe}
                srcDoc={documento.conteudo_gerado || '<p style="font-style:italic;color:#777">Sem conteúdo.</p>'}
                className="bg-white shadow-md"
                style={{ width: PAGINA_LARGURA_PX, height: alturaNaturalPx, border: '0', display: 'block' }}
              />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function clamp(valor, min, max) {
  return Math.min(max, Math.max(min, valor));
}

export default DocumentCenterPreviewPanel;
