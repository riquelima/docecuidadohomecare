/**
 * tabsConfig.js — contrato simples das abas do Workspace do Paciente.
 *
 * Diretriz da Fase B: "defina um contrato simples para as abas do Workspace,
 * padronizando título, componente, carregamento e permissões, sem criar uma
 * infraestrutura genérica." Este arquivo é exatamente isso — um array
 * estático, não um registry/plugin engine.
 *
 * Contrato de cada entrada:
 *   - key:        identificador único da aba (usado no cache e na URL de state)
 *   - label:      título exibido na TabsTrigger
 *   - Component:  recebe props `{ paciente, cached, setCache }`
 *                   · paciente → registro já carregado pela página (nunca
 *                     busca pb.collection diretamente)
 *                   · cached   → dado já carregado nesta sessão (ou undefined)
 *                   · setCache → grava o resultado da própria busca no cache
 *                     da página, para não recarregar ao trocar de aba e voltar
 *   - permissao:  opcional. Array de roles que podem ver a aba. `undefined`
 *                 = visível para todos os perfis autenticados.
 *
 * Carregamento: o Radix Tabs (components/ui/tabs.jsx) já desmonta o
 * conteúdo de abas inativas por padrão — cada Component busca seus próprios
 * dados em um useEffect ao montar (portanto só busca quando a aba é aberta
 * pela 1ª vez) e usa `cached`/`setCache` para não refazer a busca ao
 * reabrir a aba na mesma sessão.
 */
import ResumoTab from './tabs/ResumoTab';
import AssistencialTab from './tabs/AssistencialTab';
import OperacionalTab from './tabs/OperacionalTab';
import ComercialTab from './tabs/ComercialTab';
import FinanceiroTab from './tabs/FinanceiroTab';
import DocumentosTab from './tabs/DocumentosTab';
import TimelineTab from './tabs/TimelineTab';

export const PACIENTE_WORKSPACE_TABS = [
  { key: 'resumo', label: 'Resumo', Component: ResumoTab },
  { key: 'assistencial', label: 'Assistencial', Component: AssistencialTab },
  { key: 'operacional', label: 'Operacional', Component: OperacionalTab },
  { key: 'comercial', label: 'Comercial', Component: ComercialTab },
  { key: 'financeiro', label: 'Financeiro', Component: FinanceiroTab },
  { key: 'documentos', label: 'Documentos', Component: DocumentosTab },
  { key: 'timeline', label: 'Timeline', Component: TimelineTab },
];
