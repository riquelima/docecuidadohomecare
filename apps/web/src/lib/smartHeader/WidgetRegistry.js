/**
 * WidgetRegistry.js
 *
 * Catálogo declarativo dos widgets do Smart Header Center (Fase 1 / MVP).
 * ZERO IO — apenas metadados. Nenhum widget novo deve ser adicionado à
 * rotação sem antes ganhar uma entrada aqui (Escopo Fase 1, ver
 * PROPOSTA_SMART_HEADER_CENTER.md — qualquer widget fora desta lista fica
 * para fases futuras).
 *
 * Cada entrada:
 *   id             — chave usada em preferências (smartHeader.widgets.<id>)
 *                    e para localizar a função pura em widgets/<Id>Widget.js
 *   priorityGroup  — 1 Alertas críticos · 2 Pendências operacionais
 *                    (coberturas/escalas) · 3 Indicadores financeiros
 *                    · 4 Mensagens institucionais
 *                    (ordem fixada pela seção "PRIORIZAÇÃO" da spec —
 *                    não confundir com a ordem em que os widgets aparecem
 *                    no checklist de escopo, que é apenas descritiva)
 *   requiredModule — módulo de lib/permissions.js exigido para o widget
 *                    aparecer (RB-007). `null` = sempre visível (institucional).
 *   label          — rótulo exibido na tela de configuração
 *   icon           — nome do ícone lucide-react (resolvido pela camada visual)
 *   tone           — tom semântico para estilização (critico|atencao|positivo|neutro|institucional)
 */

import { MODULES } from '@/lib/permissions';

export const WIDGET_REGISTRY = Object.freeze([
  {
    id: 'alertas',
    priorityGroup: 1,
    requiredModule: MODULES.OPERACIONAL,
    label: 'Alertas críticos',
    icon: 'AlertTriangle',
    tone: 'critico',
    // BUG-010 · Sprint 10D — HOTFIX Cores Semânticas. `defaultSemanticColor` é
    // a cor própria do ícone deste widget, e mora AQUI (na definição) e não em
    // tabela paralela: `coberturas` e `escalas` compartilham o mesmo `tone`
    // ('atencao') e precisam de cores diferentes, então a cor não pode derivar
    // do tom. Precedência em `resolverCorIconeWidget`:
    // personalização do usuário → defaultSemanticColor → tom → muted.
    defaultSemanticColor: '#EAB308', // amarelo
    // Fase 5, Etapa 4 — mensagem exibida quando hideEmpty=false e este
    // widget não tem conteúdo. Dado puro, catalogado aqui (única fonte),
    // sintetizado pelo SmartHeaderEngine — nunca duplicado em outro lugar.
    emptyMessage: 'Nenhum alerta crítico',
  },
  {
    id: 'coberturas',
    priorityGroup: 2,
    requiredModule: MODULES.OPERACIONAL,
    label: 'Coberturas pendentes',
    icon: 'UserX',
    tone: 'atencao',
    defaultSemanticColor: '#D97706', // laranja
    emptyMessage: 'Nenhuma cobertura pendente',
  },
  {
    id: 'escalas',
    priorityGroup: 2,
    requiredModule: MODULES.OPERACIONAL,
    label: 'Escalas incompletas',
    icon: 'CalendarX2',
    tone: 'atencao',
    defaultSemanticColor: '#2563EB', // azul — mesmo `tone` de coberturas, cor diferente
    emptyMessage: 'Nenhuma escala incompleta',
  },
  {
    id: 'recebimentos',
    priorityGroup: 3,
    requiredModule: MODULES.FINANCEIRO,
    label: 'Recebimentos do dia',
    icon: 'TrendingUp',
    tone: 'positivo',
    defaultSemanticColor: '#059669', // verde
    // BUG-010 · Sprint 10D — decisão de PO (27/07/2026): a interface do Smart
    // Header não usa a palavra "hoje". O recorte temporal já está no rótulo
    // ("Recebimentos do dia") e no próprio propósito do painel.
    emptyMessage: 'Nenhum recebimento',
  },
  {
    id: 'pagamentos',
    priorityGroup: 3,
    requiredModule: MODULES.FINANCEIRO,
    label: 'Pagamentos do dia',
    icon: 'CreditCard',
    tone: 'neutro',
    defaultSemanticColor: '#DC2626', // vermelho
    // BUG-010 · Sprint 10D — ver nota em `recebimentos` acima.
    emptyMessage: 'Nenhum pagamento',
  },
  {
    // SMART HEADER — CORREÇÃO DE ATUALIZAÇÃO FINANCEIRA (2026-08-29): widget
    // NOVO. Semântica PENDENTE (saldo ainda não cobrado, sem recorte de
    // data) — nunca confundir com `recebimentos` (REALIZADO, "hoje"), por
    // isso `tone:'atencao'` (mesma família semântica de pendência
    // operacional usada por `coberturas`/`escalas`, mas com cor própria —
    // mesmo padrão BUG-010 de "mesmo tone, cor diferente por widget").
    id: 'aReceber',
    priorityGroup: 3,
    requiredModule: MODULES.FINANCEIRO,
    label: 'A Receber',
    icon: 'Wallet',
    tone: 'atencao',
    defaultSemanticColor: '#F59E0B', // âmbar
    emptyMessage: 'Nada a receber',
  },
  {
    // SMART HEADER — CORREÇÃO DE ATUALIZAÇÃO FINANCEIRA (2026-08-29): widget
    // NOVO. Mesma semântica PENDENTE de `aReceber` acima, lado Pagamentos —
    // nunca confundir com `pagamentos` (REALIZADO, "hoje").
    id: 'aPagar',
    priorityGroup: 3,
    requiredModule: MODULES.FINANCEIRO,
    label: 'A Pagar',
    icon: 'Receipt',
    tone: 'atencao',
    defaultSemanticColor: '#F97316', // laranja
    emptyMessage: 'Nada a pagar',
  },
  {
    id: 'frases',
    priorityGroup: 4,
    requiredModule: null,
    // HOTFIX FINAL DE CONSOLIDAÇÃO — HOTFIX 1 (2026-07-20): o hotfix
    // anterior (2026-07-20, mesmo dia) tinha fundido este item com
    // "Mensagens personalizadas" — pedido explícito do usuário para
    // DESFAZER essa fusão ("A implementação atual fundiu os dois
    // conceitos. Isso está incorreto... Não fundir os dois conceitos.").
    // Label restaurado para "Frase institucional" — este item volta a
    // controlar SOMENTE o widget institucional padrão (QuoteWidget, frase
    // embutida/rotativa configurada pela empresa), nunca as mensagens
    // cadastradas pelo próprio usuário. "Mensagens personalizadas" agora é
    // um item PRÓPRIO e independente na lista de Visualização — não faz
    // parte do WIDGET_REGISTRY (não é um widget resolvido por este
    // catálogo; ver `SmartHeaderWidgetList.jsx` para o item extra e
    // `SmartHeaderEngine.js`/`SmartHeaderPreview.jsx` para o toggle
    // `widgets.mensagensPersonalizadas`, independente deste `frases`).
    label: 'Frase institucional',
    icon: 'Heart',
    tone: 'institucional',
    defaultSemanticColor: '#7C3AED', // roxo (mensagem institucional)
    // Nunca fica vazio de verdade (QuoteWidget sempre cai no fallback
    // embutido) — mensagem aqui só por completude/defesa.
    emptyMessage: 'Nenhuma frase institucional configurada',
  },
  {
    // Feature nova (2026-07-24), aprovada pelo usuário: aniversários de
    // pacientes E profissionais, widget ÚNICO combinado (decisão do
    // usuário — "Um único widget combinado 'Aniversários'"), janela "apenas
    // hoje". `requiredModule: null` — mesma visibilidade institucional de
    // "Frase institucional" (`frases`), não é um dado operacional/financeiro
    // restrito por módulo.
    id: 'aniversarios',
    priorityGroup: 4,
    requiredModule: null,
    label: 'Aniversários',
    icon: 'PartyPopper',
    tone: 'institucional',
    defaultSemanticColor: '#7C3AED', // roxo — mesma família institucional de `frases`
    // BUG-010 · Sprint 10D — ver nota em `recebimentos` acima.
    emptyMessage: 'Nenhum aniversário',
  },
]);

/** Todos os ids de widget da Fase 1, na ordem declarada acima. */
export const WIDGET_IDS = Object.freeze(WIDGET_REGISTRY.map(w => w.id));

/**
 * HOTFIX FINAL DE CONSOLIDAÇÃO — HOTFIX 1 (2026-07-20): id/label do item
 * "Mensagens personalizadas" na seção Visualização — independente de
 * `frases` ("Frase institucional", acima). NÃO é um widget do
 * WIDGET_REGISTRY (não tem resolvedor próprio em `RESOLVEDORES`,
 * `SmartHeaderEngine.js` — controla `resolverMensagensPersonalizadas()`
 * diretamente, um mecanismo já existente desde a Fase 5.2). Exportado
 * daqui para ser a ÚNICA fonte da chave/rótulo, reaproveitada por
 * `SmartHeaderWidgetList.jsx` (o item extra na lista), `SmartHeaderEngine.js`
 * e `SmartHeaderPreview.jsx` (o toggle) — nenhuma string mágica duplicada
 * em 3 arquivos diferentes.
 */
export const CUSTOM_MESSAGES_TOGGLE_ID = 'mensagensPersonalizadas';
export const CUSTOM_MESSAGES_TOGGLE_LABEL = 'Mensagens personalizadas';

/** Busca a definição de um widget pelo id. Retorna undefined se não existir. */
export function getWidgetDefinition(id) {
  return WIDGET_REGISTRY.find(w => w.id === id);
}

/** Preferências padrão de widgets — todos habilitados (espelha o que entrará
 * em PREFERENCE_DEFAULTS.smartHeader.widgets na Fase 2 de persistência). */
export const DEFAULT_WIDGET_TOGGLES = Object.freeze(
  Object.fromEntries(WIDGET_IDS.map(id => [id, true]))
);
