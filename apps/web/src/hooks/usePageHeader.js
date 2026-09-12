import { useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { usePageHeaderContext } from '@/contexts/PageHeaderContext';

/**
 * usePageHeader — registra os metadados do cabeçalho da página atual.
 *
 * O componente PageHeader no AppShell (nunca desmontado) lê esses dados
 * e os exibe. A atualização via useLayoutEffect garante que o header seja
 * renderizado com o título correto antes do primeiro frame pintado.
 *
 * Uso em página individual:
 *   import usePageHeader from '@/hooks/usePageHeader';
 *   const MyPage = () => {
 *     usePageHeader({ title: 'Pacientes', icon: Users, headerActions: <Button>Novo</Button> });
 *     return <div>...</div>;
 *   };
 *
 * Uso via PageLayout (automático — todas as páginas com PageLayout já migram):
 *   <PageLayout title="Pacientes" icon={Users} headerActions={...}>
 *     {content}
 *   </PageLayout>
 *
 * RETORNO — `portalDeAcoes` (BUG-HEADERACTIONS-001, 2026-08-16):
 *   quando `headerActions` é informado, o hook devolve um portal que precisa
 *   ser RENDERIZADO por quem chamou. `PageLayout` já faz isso — nada muda
 *   para as páginas que o usam (a esmagadora maioria). Só quem chama este
 *   hook direto E passa `headerActions` precisa renderizar o retorno:
 *
 *     const portalDeAcoes = usePageHeader({ title, headerActions });
 *     return (<>{portalDeAcoes}<div>...</div></>);
 *
 *   Quem chama direto SEM `headerActions` (ConfigFinanceiraPage,
 *   HistoricoPage, PacienteWorkspacePage) pode ignorar o retorno — é null.
 *
 * @param {object}              config
 * @param {string}              config.title         — título da página (h1)
 * @param {React.ComponentType} [config.icon]        — ícone lucide-react
 * @param {string}              [config.subtitle]    — subtítulo/descrição
 * @param {string}              [config.fluxo]       — cadeia de etapas do fluxo
 * @param {React.ReactNode}     [config.headerActions] — botões/ações à direita
 * @param {React.ReactNode}     [config.toolbar]     — preparado para uso futuro
 * @param {Array}               [config.tabs]        — preparado para uso futuro
 * @param {string}              [config.titleSize]   — classe Tailwind do h1 (default 'text-2xl')
 * @param {number}              [config.headerActionsVersion] — OBSOLETO desde
 *                              BUG-HEADERACTIONS-001 (2026-08-16). Continua
 *                              aceito (nenhuma página precisou ser alterada) e
 *                              continua no array de dependências do efeito
 *                              abaixo, mas hoje não tem mais efeito ÚTIL: as
 *                              ações não dependem mais deste efeito para
 *                              chegar ao cabeçalho — elas vão por portal, e o
 *                              React as re-renderiza junto com a página. NÃO
 *                              usar em código novo; a presença dele num
 *                              arquivo é apenas resíduo do mecanismo antigo.
 *
 * @returns {React.ReactNode|null} `portalDeAcoes` — ver bloco RETORNO acima.
 */
const usePageHeader = ({
  title       = '',
  icon        = null,
  subtitle    = null,
  fluxo       = null,
  headerActions = null,
  toolbar     = null,
  tabs        = null,
  titleSize   = 'text-2xl',
  headerActionsVersion = 0,
} = {}) => {
  const { setConfig, slotDeAcoes } = usePageHeaderContext();

  // DS-022 FASE 1, item 3 (2026-08-03): `breadcrumbs`/`breadcrumbsKey` foram
  // removidos daqui — auditoria (DS022_AUDITORIA.md, achado 3.2) confirmou,
  // com grep exaustivo em todo o `src/`, que `breadcrumbs` não tinha mais
  // nenhum consumidor visual desde o HOTFIX 1 de `RouteBreadcrumb.jsx`
  // (2026-07-20). O campo sobrevivia só como gatilho de re-sincronização
  // deste efeito (mudar de aba fazia `breadcrumbsKey` mudar, forçando o
  // header a reler `headerActions` via o ref abaixo). Antes de remover,
  // as 5 páginas que dependiam desse efeito colateral foram reauditadas
  // (ver DS022_PHASE1_IMPLEMENTATION_REPORT.md): em nenhuma delas
  // `headerActions` varia de aparência por causa da troca de aba/view sem
  // que isso já esteja coberto por `headerActionsVersion` (ou a página nem
  // usa `headerActions`) — remoção sem regressão confirmada.
  useLayoutEffect(() => {
    setConfig({ title, icon, subtitle, fluxo, titleSize, toolbar, tabs });

    // Sem cleanup: o config permanece do lado do Provider até que a próxima
    // página execute seu useLayoutEffect e sobrescreva. Isso evita qualquer
    // frame com header vazio durante a transição de rota.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, icon, subtitle, fluxo, titleSize, headerActionsVersion]);
  // toolbar, tabs: ainda estruturas estáticas na maioria das páginas —
  // adicionadas via useEffect separado se/quando necessário.
  // headerActionsVersion: mantido no array só por compatibilidade — ver o
  // @param obsoleto acima. Regravar o config idêntico é inócuo (o
  // `setConfigState` recebe um objeto novo, o React re-renderiza o
  // PageHeader com os mesmos dados), então nenhuma das páginas que ainda o
  // passam muda de comportamento.

  // AS AÇÕES VÃO POR PORTAL (BUG-HEADERACTIONS-001).
  //
  // O portal é criado DURANTE O RENDER DA PÁGINA e devolvido para ela
  // renderizar. Consequência que corrige o bug: `headerActions` é reavaliado
  // a cada render da página, como qualquer outro JSX — um botão condicionado
  // ao estado dela (`temFiltrosAtivos ? <Limpar/> : null`) aparece e some
  // sozinho, sem depender de efeito, de ref ou de versão manual.
  //
  // `slotDeAcoes` é null no primeiro render (o `<div>` de destino ainda não
  // existe, porque o PageHeader só se desenha depois que o `title` chega
  // pelo useLayoutEffect acima). Assim que ele existe, o Provider publica o
  // novo valor de contexto e esta página re-renderiza com o portal pronto —
  // tudo dentro da mesma fase de commit, antes da pintura, sem piscar.
  if (!headerActions || !slotDeAcoes) return null;
  return createPortal(headerActions, slotDeAcoes);
};

export default usePageHeader;
