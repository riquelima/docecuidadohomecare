import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSearchParams } from 'react-router-dom';
import { Files, Star, FilterX } from 'lucide-react';
import PageLayout from '@/components/PageLayout';
// Wave 2 — Button do Design System.
import { Button } from '@/design-system';
import { ActionBar, SecondaryActionButton } from '@/components/ui/action-bar';
import pb from '@/lib/pocketbaseClient';
import { useDocumentCenter } from '@/hooks/useDocumentCenter';
import { documentCenterService } from '@/services/documentCenterService';
import { DocumentCenterFilters } from '@/components/document-center/DocumentCenterFilters';
import { DocumentCenterList } from '@/components/document-center/DocumentCenterList';
import { DocumentCenterPreviewPanel } from '@/components/document-center/DocumentCenterPreviewPanel';
import { DocumentCenterToolbar } from '@/components/document-center/DocumentCenterToolbar';
import DocumentCenterHistoricoPanel from '@/components/document-center/DocumentCenterHistoricoPanel';
import DocumentCenterPropertiesPanel from '@/components/document-center/DocumentCenterPropertiesPanel';

/**
 * DocumentCenterPage — shell da Central de Documentos
 * (Sprint B1 · B-01/B-02/B-03, Plano Técnico de Implementação · Document Center)
 *
 * REDESIGN COMPLETO (2026-07-24, a pedido explícito do usuário — especificação
 * literal reproduzida no pedido: "Refatore completamente a interface da
 * Central de Documentos... seguindo padrões de plataformas profissionais
 * como Microsoft 365, SharePoint, Google Drive, DocuSign e Adobe Acrobat").
 *
 * LAYOUT (requisito explícito — "eliminar o painel lateral atual;
 * reposicionar o Preview abaixo da lista; o preview deve ocupar
 * praticamente toda a largura disponível"): a grade de 2 colunas
 * (`lg:grid-cols-[1fr_380px]`, lista à esquerda + coluna de 380px à
 * direita com Exportar/Favoritar/Tags/Histórico empilhados) foi
 * INTEIRAMENTE removida. A nova composição é vertical, largura total, nesta
 * ordem: Filtros (via `PageLayout.filtros`, já no topo por padrão) → Lista
 * (com contadores/seleção múltipla) → Toolbar única → Preview grande. Os
 * antigos componentes de coluna lateral (`DocumentCenterExportBar`,
 * `DocumentCenterFavoritoButton`, o botão solto "Ver Histórico",
 * `DocumentCenterTagsEditor` sempre visível) foram substituídos por
 * `DocumentCenterToolbar` (barra única) + `DocumentCenterPropertiesPanel`
 * (Sheet, embute Tags) + `DocumentCenterHistoricoPanel` (agora Sheet, não
 * mais Card espremido — corrige "botão Histórico cortado").
 *
 * Link profundo ("Compartilhar" da toolbar): lê `?doc=<id>` da URL ao
 * montar e resolve esse documento diretamente via
 * `documentCenterService.listarDocumentosCentro({ filtros: { id } })` —
 * funciona mesmo que o documento não esteja na página atual da listagem
 * (paginação/busca/ordenação não são alteradas para isso). Sem esse
 * parâmetro, comportamento idêntico ao anterior (nada pré-selecionado).
 *
 * REFINAMENTO VISUAL (2026-07-24, pós-entrega — pedido explícito do
 * usuário: "refinamento visual... NÃO alterar arquitetura/regras de
 * negócio/serviços/hooks/fluxo de dados"): tarefa exclusivamente de
 * UI/organização, sem tocar `documentCenterService.js` — só ONDE/COMO os
 * controles já existentes são exibidos.
 *   - "Favoritos" e "Limpar filtros" viraram AÇÕES GLOBAIS do cabeçalho, via
 *     `PageLayout.headerActions` (mecanismo já existente e padrão do
 *     sistema — mesmo usado em `DocumentCenterAnexosPage.jsx`/
 *     `PendenciasPage.jsx` — nenhum CSS novo para "grudar no título").
 *     Reaproveita o mesmo padrão visual (`Button` com troca de `variant`
 *     default/outline conforme o estado) já usado antes dentro de
 *     `DocumentCenterFilters.jsx` para o mesmo botão, só relocado. "Limpar
 *     filtros" chama `resetTableState()` — já existia em
 *     `useDataTableController`/`useDocumentCenter`, nunca era usado nesta
 *     tela; só passou a ser consumido, nenhuma função nova.
 *   - "Favoritos" fica fora do `<ActionBar>` (que reúne só "Limpar
 *     filtros") de propósito — é um alternador de visualização/filtro, não
 *     uma "ação"; mesma distinção já documentada em `action-bar.jsx`
 *     ("segmented controls... devem ficar visualmente separados da
 *     ActionBar").
 *
 * CORREÇÃO (2026-07-24, pós-entrega — reportado pelo usuário com prints:
 * clicar "Favoritos" filtrava corretamente, mas depois de recarregar a
 * página o filtro às vezes continuava aplicado e às vezes não, de forma
 * inconsistente): "Favoritos" deixou de escrever em `filters.favoritos`
 * (chave persistida nas preferências do usuário por `useDataTableController`,
 * sujeita a uma condição de corrida entre o estado inicial síncrono e a
 * restauração assíncrona da preferência salva — ver diagnóstico completo em
 * `useDocumentCenter.js`, `favoritosAtivo`) — agora usa `favoritosAtivo`/
 * `setFavoritosAtivo`, um estado próprio do hook, NUNCA persistido. Efeito:
 * a cada carregamento da página o filtro sempre começa desligado
 * (determinístico), e clicar duas vezes no mesmo carregamento sempre
 * alterna corretamente (mostrar favoritos → clicar de novo → voltar para
 * todos) — o comportamento esperado, confirmado pelo usuário.
 *
 * BARRA DE FILTROS + TOOLBAR FIXAS NO TOPO (2026-07-24, pedido explícito do
 * usuário, decisão tomada junto com ele: "colocar essa barra inteira embaixo
 * dos filtros no topo da tela e congelar a rolagem... quando rolamos a lista
 * de documentos, daí o botão [Visualizar] passa a ter utilidade e corrigir a
 * rolagem"): motivo do pedido — `DocumentCenterToolbar` (com o botão
 * "Visualizar") vivia ENTRE a Lista e o Preview; numa lista longa, rolar
 * para ver documentos mais abaixo also rolava a Toolbar para fora da tela,
 * então "Visualizar" (que deveria trazer o Preview de volta à vista) ficava
 * inalcançável sem antes rolar manualmente de volta — e mesmo quando
 * alcançável, `scrollIntoView({ block: 'start' })` não considerava nenhum
 * offset, então o Preview podia parar coberto pela própria barra.
 *
 * Fix: `DocumentCenterFilters` + `DocumentCenterToolbar` passaram a viver
 * JUNTOS num wrapper `sticky top-0` (só local a esta página — `PageLayout.jsx`,
 * compartilhado por todo o sistema, NÃO foi alterado; a "fixação" é só uma
 * classe CSS no wrapper que esta página passa para o slot `filtros` já
 * existente do `PageLayout`). `DocumentCenterToolbar` saiu do stack
 * Lista/Preview (`children`) e entrou nesse wrapper, logo abaixo dos
 * filtros — agora nunca rola para fora da tela, e "Visualizar" fica sempre
 * alcançável, em qualquer ponto de rolagem da lista.
 *
 * A altura real desse bloco fixo é medida (`ResizeObserver`, `alturaFixa`) e
 * repassada como `scrollMarginTop` para `DocumentCenterPreviewPanel.jsx` —
 * `scrollIntoView` (nativo do navegador) respeita `scroll-margin-top` do
 * alvo automaticamente, então "Visualizar" agora sempre para com o Preview
 * logo ABAIXO da barra fixa, nunca escondido atrás dela. Ressalva física
 * (não resolvida por este ajuste, e não fazia parte do pedido): com uma
 * lista muito curta (1-2 documentos), pode não haver altura de página
 * suficiente para rolar o Preview até encostar exatamente sob a barra —
 * mesma limitação de qualquer `scrollIntoView` num documento curto; não
 * afeta listas com volume normal de documentos, que é o caso de uso real do
 * botão.
 *
 * CORREÇÃO (2026-07-24, pós-entrega — reportado pelo usuário novamente após
 * o fix acima, confirmando explicitamente que não era cache do navegador:
 * "fiz as duas coisas que vc citou e não funcionou"): a barra continuava
 * rolando junto com a página, `sticky top-0` não fazia efeito nenhum.
 *
 * Causa raiz real: o wrapper `sticky` estava sendo passado pelo slot
 * `filtros` do `PageLayout` — e `PageLayout.jsx` (compartilhado, não pode
 * ser alterado) renderiza `filtros` dentro de um `<div className="mt-2
 * space-y-4">{indicadores}{filtros}</div>` que é IRMÃO de `<div
 * className="mt-6">{children}</div>` (onde Lista/Preview vivem), não pai
 * dele. `position: sticky` só consegue "grudar" enquanto a caixa do PRÓPRIO
 * elemento pai ainda está passando pela viewport — e como esse `div`
 * "mt-2 space-y-4" não tem mais nada dentro além da própria barra fixa
 * (sem `indicadores` nesta página), a altura desse pai é, na prática, a
 * mesma altura da barra: não sobra nenhum espaço de rolagem para o
 * `sticky` "atravessar". Resultado: o navegador nunca tinha margem para
 * manter a barra visualmente parada — ela se comportava como `position:
 * static`, exatamente o sintoma relatado. Isso não tinha relação com
 * cache/build desatualizado.
 *
 * Fix definitivo: `filtrosEBarraFixa` saiu do slot `filtros` do
 * `PageLayout` e passou a ser o primeiro item dentro do MESMO `<div
 * className="flex flex-col gap-3">` que contém `DocumentCenterList` +
 * `DocumentCenterPreviewPanel` — um container que este arquivo já controla
 * por completo e que cresce naturalmente até a altura de Lista+Preview
 * somadas (bem maior que a barra), dando ao `sticky` espaço de sobra para
 * permanecer "grudado" no topo enquanto o restante rola por baixo. Nenhuma
 * mudança em `PageLayout.jsx` (continua fora de escopo) — prop `filtros`
 * simplesmente deixou de ser usada por esta página.
 */
const DocumentCenterPage = () => {
  const {
    data: documentos,
    loading,
    page,
    totalPages,
    totalItems,
    perPage,
    setPage,
    setPerPage,
    sortField,
    sortDir,
    handleSort,
    search,
    setSearch,
    filters,
    setFilters,
    selectedId,
    setSelectedId,
    clearSelection,
    selectedIds,
    toggleSelectedId,
    clearMultiSelection,
    toggleSelectAll,
    totalGeral,
    recarregarTotalGeral,
    refetch,
    resetTableState,
    favoritosAtivo,
    setFavoritosAtivo,
  } = useDocumentCenter();

  // CORREÇÃO (2026-07-24, pós-entrega — usuário pediu explicitamente "um
  // botão de limpar filtro no padrão do sistema"): a versão anterior só
  // mostrava "Limpar filtros" quando `temFiltrosAtivos` era true — e na
  // época isso divergia do que existia em `ContratosPage.jsx`/
  // `LeadsPage.jsx`/`PropostasPage.jsx` (botão sempre visível). Alinhado
  // então: botão sempre visível, ícone `FilterX`, rótulo "Limpar Filtros".
  //
  // DS-021 (Contextual Actions), FASE 2 (2026-08-03, decisão explícita do
  // Product Owner no mandato da FASE 2 — "Document Center: aplicar
  // exclusivamente as regras do DS-021; caso exista comportamento
  // documentado que conflite com o padrão, documentar antes de alterar"):
  // esta é uma reversão DELIBERADA da decisão de 2026-07-24 acima, não um
  // esquecimento. Dois fatos justificam a reversão agora: (1) as 3 telas
  // citadas como "padrão homologado" pela decisão de 2026-07-24
  // (Contratos/Leads/Propostas) já não existem mais nessa forma — a FASE 1
  // do DS-021 (2026-08-03) tornou "Limpar Filtros" contextual nas 3, então
  // a referência que justificava "sempre visível" aqui não existe mais no
  // código atual; (2) a taxonomia oficial DS-021 (que não existia em
  // 2026-07-24) classifica "Limpar Filtros" como Ação Contextual (Tipo B)
  // em todo o sistema. `temFiltrosAtivos` (a variável removida na correção
  // de 2026-07-24) volta a existir aqui, recalculada a partir do estado
  // real do controller (`search`/`filters`/`favoritosAtivo`) — nenhuma
  // função nova, nenhuma mudança de fetch/regra de negócio.
  const temFiltrosAtivos = !!search || Object.values(filters).some(v => v !== '' && v != null) || favoritosAtivo;

  const handleLimparFiltros = () => {
    resetTableState();
    setFavoritosAtivo(false);
  };

  const headerActions = (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant={favoritosAtivo ? 'primary' : 'outline'}
        aria-pressed={favoritosAtivo}
        onClick={() => {
          setFavoritosAtivo((v) => !v);
          setPage(1);
        }}
        iconStart={<Star className={`h-4 w-4 ${favoritosAtivo ? 'fill-current' : ''}`} />}
      >
        Favoritos
      </Button>
      <ActionBar
        secondary={temFiltrosAtivos ? (
          <SecondaryActionButton icon={FilterX} onClick={handleLimparFiltros}>
            Limpar Filtros
          </SecondaryActionButton>
        ) : null}
      />
    </div>
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const [documentoDireto, setDocumentoDireto] = useState(null);

  // Resolve o link profundo `?doc=` (ver cabeçalho do arquivo) — roda 1x ao
  // montar. Remove o parâmetro da URL depois de resolver, para que a
  // seleção volte a se comportar normalmente ao navegar (não fica "preso"
  // reabrindo o mesmo documento a cada re-render).
  useEffect(() => {
    const docId = searchParams.get('doc');
    if (!docId) return;
    let cancelado = false;
    documentCenterService
      .listarDocumentosCentro({
        perPage: 1,
        filtros: { id: docId },
        contextoUsuario: { role: pb.authStore.model?.role, id: pb.authStore.model?.id },
      })
      .then((resultado) => {
        if (cancelado) return;
        const doc = resultado?.dados?.[0];
        if (doc) {
          setDocumentoDireto(doc);
          setSelectedId(doc.id);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelado) {
          const proximos = new URLSearchParams(searchParams);
          proximos.delete('doc');
          setSearchParams(proximos, { replace: true });
        }
      });
    return () => { cancelado = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const documentoSelecionado = useMemo(() => {
    const daPagina = (documentos || []).find((d) => d.id === selectedId);
    if (daPagina) return daPagina;
    if (documentoDireto?.id === selectedId) return documentoDireto;
    return null;
  }, [documentos, selectedId, documentoDireto]);

  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [propriedadesAberto, setPropriedadesAberto] = useState(false);

  // CORREÇÃO (2026-07-24 — ver `DocumentCenterPreviewPanel.jsx` e
  // `DocumentCenterPropertiesPanel.jsx`, "contagem da página não está
  // funcionando bem... aproximadamente 2 páginas... propriedade
  // aproximadamente 8"): fonte única para o total de páginas — o Preview
  // mede de verdade (altura renderizada) e repassa para cá; Propriedades
  // recebe o MESMO número, em vez de calcular o seu próprio (heurística
  // diferente, por isso os dois números divergiam). `useCallback` para não
  // recriar a função a cada render (o Preview ignora identidade na sua
  // dependência, mas não custa manter estável).
  const [totalPaginasPreview, setTotalPaginasPreview] = useState(null);
  const handleTotalPaginasChange = useCallback((n) => setTotalPaginasPreview(n), []);

  // Ver cabeçalho do arquivo ("BARRA DE FILTROS + TOOLBAR FIXAS NO TOPO") —
  // mede a altura real do bloco fixo (filtros + toolbar) para poder avisar
  // o Preview quanto de "respiro" reservar no topo (`scrollMarginTop`).
  const filtrosToolbarRef = useRef(null);
  const [alturaFixa, setAlturaFixa] = useState(0);

  useLayoutEffect(() => {
    const medir = () => setAlturaFixa(filtrosToolbarRef.current?.offsetHeight || 0);
    medir();
    if (!filtrosToolbarRef.current || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(medir);
    obs.observe(filtrosToolbarRef.current);
    return () => obs.disconnect();
  }, []);

  const handleSelecionar = (id) => {
    setHistoricoAberto(false);
    setPropriedadesAberto(false);
    setSelectedId(id);
  };

  const handleExcluirConcluido = () => {
    clearSelection();
    clearMultiSelection();
    setHistoricoAberto(false);
    setPropriedadesAberto(false);
    refetch();
    recarregarTotalGeral();
  };

  // Ver cabeçalho do arquivo ("BARRA DE FILTROS + TOOLBAR FIXAS NO TOPO") —
  // Filtros + Toolbar juntos, fixos (`sticky top-0`). Renderizado como
  // primeiro item do stack `children` (junto com Lista/Preview), NÃO mais
  // via slot `filtros` do PageLayout — ver correção "CORREÇÃO (2026-07-24,
  // pós-entrega...)" no cabeçalho do arquivo para o motivo. `bg-background`
  // evita que as linhas da lista "transpareçam" por baixo ao rolar; `z-10`
  // mantém acima da lista, abaixo de qualquer Sheet/Dialog (que usam
  // z-index bem maior no design system).
  //
  // CORREÇÃO (2026-07-24, pós-entrega — reportado com 2 prints: "agora ele
  // congelou, mas ele se movimenta quando passa a lista por ele... a
  // distância diminuindo entre a descrição do título e o filtro quando
  // rolo a página"): o congelamento em si já funcionava (fix anterior), mas
  // ANTES de travar em definitivo no topo, a barra ainda "deslizava" um
  // trecho — comportamento normal de `sticky`, que só passa a se comportar
  // como fixo depois de a rolagem "alcançar" a posição natural do
  // elemento. Aqui essa distância vinha do espaçamento por cima do bloco:
  // `pt-4` do wrapper externo do `PageLayout.jsx` + `mt-6` do wrapper do
  // `children` (compartilhados, não alterados) — 16px + 24px = 40px que a
  // barra precisava "percorrer" a cada rolagem antes de travar, e é
  // exatamente esse trecho que aparecia como movimento nos prints.
  //
  // Fix: separar um wrapper EXTERNO (`sticky top-0`, com margem negativa
  // `-mt-10`, cancelando os mesmos 40px) do conteúdo INTERNO (com o `ref`
  // de medição). A margem negativa "puxa" a caixa do sticky para cima,
  // ocupando o mesmo espaço em branco que antes ficava por cima dela (não
  // existe nada ali para cobrir — é só padding vazio da página). Resultado:
  // a caixa sticky já nasce encostada no topo da área rolável, então trava
  // (visualmente) desde o primeiro pixel de rolagem — sem trecho de
  // "deslize" para o olho notar. O `ref`/`ResizeObserver` continuam no
  // wrapper INTERNO, medindo só a altura real de Filtros+Toolbar (sem os
  // 40px de compensação), então `alturaFixa`/`scrollMarginTop` (repassado
  // ao Preview) continuam corretos — não ficam inflados por esse ajuste
  // puramente visual.
  //
  // CORREÇÃO (2026-07-24, pós-entrega — "reduzir esse espaço entre o
  // filtro e a descrição do título"): o `pt-*` interno (respiro visual
  // devolvido acima do conteúdo, dentro da caixa já "grudada" no topo) não
  // precisa ser igual aos 40px cancelados pela margem negativa — os dois
  // valores são independentes (a margem negativa só existe para a caixa
  // "nascer" encostada no topo e destravar o sticky sem deslize; o padding
  // interno é só respiro visual). Reduzido de `pt-10` (40px, igual ao
  // espaçamento antigo) para `pt-6` (24px) — mesmo respiro entre
  // título/subtítulo e filtros já usado no restante do sistema
  // (`PageLayout.jsx` padrão: `pt-4` + `mt-2` = 24px nas páginas que usam o
  // slot `filtros` normalmente, ex. Leads/Contratos/Propostas).
  // DS-022 HOTFIX 3 (2026-08-03, mandato explícito do PO — achado por
  // inspeção de pixel, não só visual): este `<div>` precisa de um fundo
  // OPACO por ser `sticky` (sem opacidade sólida, o conteúdo rolado por
  // baixo apareceria "vazando" através dele). O fundo escolhido
  // originalmente, `bg-background`, é a cor do CABEÇALHO da página
  // (`--background`, #F9FAFB) — não a cor da ÁREA DE CONTEÚDO onde este
  // bloco realmente vive dentro de `<main>` (`--ds-bg-content`, #F4F6F8,
  // ligeiramente mais escura). Resultado: a cor clara do cabeçalho
  // "invadia" visualmente toda a extensão de Filtros + Toolbar (confirmado
  // por amostragem de pixel: ~237px de `#F9FAFB` ininterrupto, cobrindo
  // título+descrição+filtros+botões, quando deveria parar ~90px depois do
  // título, na borda logo abaixo da descrição — como acontece em todas as
  // outras páginas, nenhuma das quais tem um bloco sticky equivalente
  // pintado com a cor errada). Trocado para `bg-ds-bg-content` — a MESMA
  // cor que `<main>` já usa (ver `AppShell.jsx`), então o bloco passa a se
  // misturar com o resto da área de conteúdo em vez de destacar como uma
  // "caixa clara" à parte. Continua 100% opaco (o objetivo original do
  // `bg-*` aqui) — só a cor mudou, nada do mecanismo `sticky`/`-mt-10`/
  // `pt-6` foi tocado.
  //
  // DS-022 HOTFIX 4 (2026-08-03, mesma sessão do HOTFIX 3, achado também
  // por amostragem de pixel — o usuário reportou "está faltando somente a
  // linha de contorno na divisa entre as duas cores, compare com as outras
  // páginas"): `<main>` (`AppShell.jsx`) desenha, em todo o sistema, uma
  // linha sutil de 1px (`SYSTEM_THEME.intersection.surfaceInsetShadow`,
  // `inset 0 1px 0 rgba(13,27,42,0.10)`) bem no topo da própria caixa —
  // exatamente na fronteira entre a cor do cabeçalho e a cor da área de
  // conteúdo. Confirmado por amostragem de pixel: em todas as outras
  // páginas essa linha aparece (`rgb(220,224,226)` num fundo de
  // `rgb(244,246,248)`); em Documentos Gerados ela desaparecia.
  //
  // Causa raiz: este `<div>` é o ÚNICO bloco do sistema cuja caixa (por
  // causa do `-mt-10` acima, que cancela exatamente os 40px de
  // `pt-4`+`mt-6` do `PageLayout`) nasce encostada no pixel 0 do próprio
  // `<main>` — coincide, pixel a pixel, com a linha que `<main>` desenha
  // ali. Como este bloco é opaco (precisa ser, ver comentário acima) e
  // fica por cima de `<main>` na pilha de renderização, sua própria tinta
  // cobria a linha do `<main>` por baixo.
  //
  // Fix: em vez de recriar a sombra aqui (duplicaria a regra condicional
  // de `AppShell.jsx`, que só pinta essa linha no modo "institucional" e
  // fora do `focusMode` — estado que esta página não tem motivo para
  // conhecer), usa-se `border-t border-t-transparent` + `bg-clip-padding`:
  // o fundo (`bg-ds-bg-content`) passa a parar 1px antes do topo da caixa
  // (a borda transparente "abre uma frincha"), e o que aparece nesse 1px é
  // exatamente o que já está pintado embaixo — a própria linha de
  // `<main>`, sempre correta em qualquer modo (institucional/legado,
  // focado/não-focado), sem duplicar nenhuma lógica. Testado e confirmado
  // por amostragem de pixel tanto em repouso quanto durante a rolagem (a
  // caixa continua "grudada" no mesmo pixel 0, `top`/`-mt-10` inalterados
  // — só passou a deixar 1px do próprio fundo transparente).
  const filtrosEBarraFixa = (
    <div className="sticky top-0 z-10 bg-ds-bg-content -mt-10 pt-6 border-t border-t-transparent bg-clip-padding">
      <div ref={filtrosToolbarRef} className="pb-3 space-y-3">
        <DocumentCenterFilters search={search} onSearchChange={setSearch} filtros={filters} onFiltrosChange={setFilters} />
        <DocumentCenterToolbar
          documento={documentoSelecionado}
          selectedIds={selectedIds}
          onAbrirHistorico={() => setHistoricoAberto(true)}
          onAbrirPropriedades={() => setPropriedadesAberto(true)}
          onExcluirConcluido={handleExcluirConcluido}
        />
      </div>
    </div>
  );

  return (
    <>
      <Helmet><title>Documentos Gerados — Documentos</title></Helmet>
      <PageLayout
        title="Documentos Gerados"
        icon={Files}
        subtitle="Consulte e gerencie os documentos gerados."
        headerActions={headerActions}
        // DS-021 FASE 2 (2026-08-03): `title`/`icon`/`subtitle` são
        // constantes fixas nesta página — sem `headerActionsVersion`, o
        // mecanismo documentado em `PageLayout.jsx` (mesmo hotfix do
        // Dashboard, 2026-07-30) nunca percebe que `headerActions` mudou de
        // conteúdo visual, e o header persistente ficaria preso no
        // snapshot do primeiro render. Antes desta Wave isso já afetava o
        // toggle "Favoritos" (cor primary/outline) silenciosamente; agora
        // afetaria também a nova visibilidade condicional de "Limpar
        // Filtros" — por isso precisa entrar aqui, não é escopo novo.
        headerActionsVersion={(favoritosAtivo ? 1 : 0) + (temFiltrosAtivos ? 2 : 0)}
      >
        {/* REFINAMENTO VISUAL (2026-07-24 — "ESPAÇAMENTOS: reduzir espaços
            verticais"): gap-4 → gap-3 entre Lista/Preview — ajuste local a
            este stack (não é um valor compartilhado por outras páginas),
            contribui para a tabela/preview ganharem mais espaço útil sem
            tocar nos espaçamentos fixos de `PageLayout.jsx` (compartilhado
            por toda a aplicação — fora de escopo desta tarefa, que é só a
            Central de Documentos).

            CORREÇÃO (2026-07-24, pós-entrega — ver cabeçalho do arquivo):
            `filtrosEBarraFixa` passou a ser o PRIMEIRO item deste mesmo
            `flex flex-col`, junto com Lista/Preview, em vez de ir pelo slot
            `filtros` do PageLayout — só assim o `sticky top-0` tem um pai
            alto o bastante (este `div`, que cresce com Lista+Preview) para
            conseguir "grudar" de verdade ao rolar.

            DS-022 FASE 4, Item 2 (2026-08-03, mandato explícito do PO —
            auditoria visual completa desta página vs. o padrão do resto do
            sistema): o único ponto real de divergência estrutural
            encontrado foi aqui — o espaço entre `filtrosEBarraFixa` e
            `DocumentCenterList` estava usando o mesmo `gap-3` (12px) do
            ajuste de 24/07 acima, quando o padrão oficial de `PageLayout.jsx`
            para o espaço entre o bloco de filtros e o conteúdo da página é
            `mt-6` (24px) — o mesmo valor já usado por toda página com slot
            `filtros` (Cuidadoras, Pacientes, etc., confirmado por captura de
            tela comparativa nesta Wave). `filtrosEBarraFixa` saiu do `flex
            flex-col gap-3` e ganhou um wrapper próprio com `mt-6`; Lista e
            Preview continuam num `flex flex-col gap-3` interno — o
            `gap-3` de 24/07 (Lista↔Preview) foi mantido exatamente como
            estava, por ser uma decisão explícita e já aprovada do usuário
            para ESSA relação específica, sem equivalente em nenhuma outra
            página do sistema para comparar (ver
            DS022_PHASE4_IMPLEMENTATION_REPORT.md para a análise completa).
            Puramente estrutural/visual — nenhum filtro, ação, dado ou
            comportamento de rolagem/`sticky` foi alterado; `alturaFixa`
            (medida via `ResizeObserver` no `ref` interno de
            `filtrosEBarraFixa`) não é afetada por este `margin`, que fica
            fora do elemento medido. */}
        <div className="flex flex-col">
          {filtrosEBarraFixa}

          <div className="flex flex-col gap-3 mt-6">
            <DocumentCenterList
              documentos={documentos}
              loading={loading}
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              totalGeral={totalGeral}
              perPage={perPage}
              setPage={setPage}
              setPerPage={setPerPage}
              sortField={sortField}
              sortDir={sortDir}
              handleSort={handleSort}
              selectedId={selectedId}
              setSelectedId={handleSelecionar}
              selectedIds={selectedIds}
              onToggleSelectedId={toggleSelectedId}
              onToggleSelectAll={toggleSelectAll}
            />

            <DocumentCenterPreviewPanel
              documento={documentoSelecionado}
              onFechar={() => { clearSelection(); setHistoricoAberto(false); setPropriedadesAberto(false); }}
              onTotalPaginasChange={handleTotalPaginasChange}
              scrollMarginTop={alturaFixa + 16}
            />
          </div>
        </div>

        <DocumentCenterHistoricoPanel
          documento={documentoSelecionado}
          aberto={historicoAberto}
          onFechar={() => setHistoricoAberto(false)}
        />
        <DocumentCenterPropertiesPanel
          documento={documentoSelecionado}
          aberto={propriedadesAberto}
          onFechar={() => setPropriedadesAberto(false)}
          totalPaginasEstimado={totalPaginasPreview}
        />
      </PageLayout>
    </>
  );
};

export default DocumentCenterPage;
