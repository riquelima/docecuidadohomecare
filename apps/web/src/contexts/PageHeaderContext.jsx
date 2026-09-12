import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

/**
 * PageHeaderContext — fonte de verdade do cabeçalho de página do Salutis Care OS.
 *
 * Arquitetura: o componente visual PageHeader vive no AppShell (App.jsx),
 * nunca é desmontado durante a navegação. Cada página registra seus dados
 * via usePageHeader() e o header atualiza sem precisar se remontar.
 *
 * Isso elimina o artefato de composição GPU que ocorria quando o sticky header
 * era recriado a cada troca de rota (PageLayout dentro de cada página).
 *
 * Diagnóstico documentado: auditoria de renderização 2026-07-10.
 *
 * DS-022 FASE 1, item 3 (2026-08-03): campo `breadcrumbs` removido deste
 * shape. Auditoria (DS022_AUDITORIA.md, achado 3.2) confirmou que não tinha
 * nenhum consumidor visual: `RouteBreadcrumb.jsx`, único componente que
 * renderiza uma trilha no Header global, parou de ler qualquer nível extra
 * a partir do HOTFIX 1 (2026-07-20 — "Apenas: 🏠", ver cabeçalho do próprio
 * arquivo) e `PageHeader.jsx` nunca chegou a desestruturar este campo do
 * config. Reconfirmado nesta Wave antes da remoção (grep exaustivo em todo
 * `src/components`, `src/pages`, `src/hooks`, `src/contexts` — zero
 * consumidores). As 5 páginas que passavam `breadcrumbs` (Escala, Eventos
 * Assistenciais, Histórico, Config. Financeira, Agenda de Eventos) também
 * tiveram a prop removida na mesma Wave — ver
 * DS022_PHASE1_IMPLEMENTATION_REPORT.md para a verificação completa de que
 * nenhuma delas dependia do efeito colateral de re-sincronização que o
 * campo também causava (`breadcrumbsKey` no array de deps de
 * `usePageHeader`, também removido).
 *
 * SHAPE do config:
 *   title        {string}            — título da página (h1)
 *   icon         {ComponentType}     — ícone lucide-react (opcional)
 *   subtitle     {string}            — subtítulo/descrição (opcional)
 *   fluxo        {string}            — cadeia de etapas do fluxo (opcional)
 *   titleSize    {string}            — classe Tailwind de tamanho do h1 (default 'text-2xl')
 *   toolbar      {ReactNode}         — barra de ferramentas abaixo do título — preparado para uso futuro
 *   tabs         {Array}             — abas de navegação interna — preparado para uso futuro
 *
 * BUG-HEADERACTIONS-001 (2026-08-16) — headerActions deixou de trafegar pelo
 * contexto e passou a ser um PORTAL.
 *
 * COMO ERA (e por que quebrava):
 *   `headerActions` era um ReactNode guardado num `useRef` do Provider. O
 *   `PageHeader` (que vive no AppShell e NUNCA desmonta) lia
 *   `headerActionsRef.current` durante o SEU próprio render — e ele só
 *   re-renderiza quando o `config` (state) muda. O ref, por sua vez, só era
 *   reescrito dentro do `useLayoutEffect` de `usePageHeader`, cujo array de
 *   dependências continha apenas primitivos (`title`/`icon`/`subtitle`/
 *   `fluxo`/`titleSize`/`headerActionsVersion`).
 *
 *   Resultado: uma página cujo botão depende do PRÓPRIO ESTADO dela (o caso
 *   clássico: `temFiltrosAtivos ? <Limpar Filtros/> : null`) ficava congelada
 *   no primeiro snapshot — sem filtro no mount, o botão nunca aparecia por
 *   mais que o usuário filtrasse. O contorno oficial era a página lembrar de
 *   passar `headerActionsVersion` com um bit por variável; 12 telas de
 *   listagem (Leads, Propostas, Contratos, Pacientes, Cuidadoras,
 *   Adiantamentos, Pagamentos, Recebimentos, Despesas, Plano Assistencial,
 *   Competências) não passavam — e o `temFiltrosAtivos` delas era código
 *   morto. Um contorno que precisa ser lembrado tela a tela não é mecanismo:
 *   é uma armadilha com 12 vítimas confirmadas.
 *
 * COMO É AGORA:
 *   O Provider expõe apenas o ELEMENTO DE DESTINO (`slotDeAcoes`) — o `<div>`
 *   que o `PageHeader` reserva à direita do título. `usePageHeader` devolve
 *   um `createPortal(headerActions, slotDeAcoes)`, renderizado pela própria
 *   página. As ações passam a ser parte da ÁRVORE REACT DA PÁGINA (só o DOM
 *   é que vai parar no cabeçalho), então re-renderizam junto com ela, pelo
 *   caminho normal do React — sem ref, sem versão, sem nada para lembrar.
 *   O `PageHeader` continua sem re-renderizar por causa das ações (o portal
 *   não toca no state dele), que era a razão original do ref.
 */

const EMPTY_CONFIG = {
  title:       '',
  icon:        null,
  subtitle:    null,
  fluxo:       null,
  titleSize:   'text-2xl',
  toolbar:     null,
  tabs:        null,
};

const PageHeaderContext = createContext(null);

export const PageHeaderProvider = ({ children }) => {
  const [config, setConfigState] = useState(EMPTY_CONFIG);

  // Elemento de destino do portal de ações — o `<div>` que o `PageHeader`
  // reserva à direita do título. É STATE (não ref) de propósito: a página
  // precisa RE-RENDERIZAR quando o destino passa a existir, senão o portal
  // nunca seria criado. Muda no máximo duas vezes por sessão (null → div
  // quando o primeiro título é registrado; div → null se o header sumir),
  // então não reintroduz o custo de re-render que o ref evitava.
  const [slotDeAcoes, setSlotDeAcoes] = useState(null);

  // Callback ref — o React a chama com o nó no mount e com null no unmount.
  // Estável (useCallback sem deps) para não desmontar/remontar o slot a cada
  // render do Provider.
  const registrarSlotDeAcoes = useCallback((elemento) => {
    setSlotDeAcoes(elemento ?? null);
  }, []);

  // `headerActions` é aceito e DESCARTADO aqui apenas para blindar o contexto
  // contra um ReactNode vazando para dentro do `config` (state) caso algum
  // chamador antigo ainda o envie — as ações não trafegam mais por este
  // objeto, elas vão pelo portal (ver cabeçalho deste arquivo).
  const setConfig = useCallback(({ headerActions: _ignorado, ...rest }) => {
    setConfigState({ ...EMPTY_CONFIG, ...rest });
  }, []);

  // useMemo garante que o objeto de contexto só é recriado quando o config
  // ou o destino do portal mudam. `setConfig`/`registrarSlotDeAcoes` são
  // useCallback → referências estáveis.
  const contextValue = useMemo(
    () => ({ config, setConfig, slotDeAcoes, registrarSlotDeAcoes }),
    [config, setConfig, slotDeAcoes, registrarSlotDeAcoes],
  );

  return (
    <PageHeaderContext.Provider value={contextValue}>
      {children}
    </PageHeaderContext.Provider>
  );
};

/**
 * Hook interno — usado por PageHeader e usePageHeader.
 * Lança erro se chamado fora do PageHeaderProvider.
 */
export const usePageHeaderContext = () => {
  const ctx = useContext(PageHeaderContext);
  if (!ctx) throw new Error('[PageHeaderContext] usePageHeaderContext deve ser usado dentro de PageHeaderProvider.');
  return ctx;
};

export default PageHeaderContext;
