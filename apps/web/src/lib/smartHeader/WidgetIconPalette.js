/**
 * WidgetIconPalette.js
 *
 * Paleta de cor dos ícones dos widgets do Smart Header — fonte ÚNICA,
 * compartilhada por `SmartHeaderContent.jsx` (modos discretos: Estático/
 * Rotação) e `SmartHeaderTicker.jsx` (Bloomberg/Marquee, contínuos). Antes
 * cada um tinha sua PRÓPRIA cópia idêntica de `TONE_ICON_COLOR` — este
 * módulo elimina a duplicação (nenhum dos dois arquivos muda de
 * comportamento, só passam a ler daqui).
 *
 * HOTFIX — PALETA SEMÂNTICA DOS ÍCONES (2026-07-20): a paleta anterior
 * (tons -600/-700 do Tailwind) tinha baixo contraste sobre o fundo verde
 * escuro do Header. Trocada por uma paleta -400 (vivos, otimizados para
 * fundo escuro), pedida explicitamente por widget: Recebimentos verde
 * (`green-400`), Pagamentos vermelho (`red-400`), Alertas âmbar
 * (`amber-400`), Coberturas laranja (`orange-400`), Escalas azul claro
 * (`sky-400`), Mensagens violeta (`violet-400`).
 *
 * Coberturas e Escalas COMPARTILHAM o mesmo `tone` ('atencao', ver
 * `WidgetRegistry.js`) mas precisam de cores DIFERENTES — por isso a
 * paleta nova é por `widget.id` (`WIDGET_ICON_COLOR`), não por `tone`.
 * `TONE_ICON_COLOR` continua existindo só como fallback, para widgets sem
 * entrada em `WIDGET_ICON_COLOR` (ex.: mensagens personalizadas, id
 * `msg-...`, ver `CustomMessageWidget.js` — caem em `tone: 'institucional'`,
 * mesma família violeta de "Mensagens", leitura consistente).
 *
 * Só a COR mudou aqui — nenhuma mudança de layout, texto, animação,
 * espaçamento ou arquitetura do Smart Header.
 */

export const WIDGET_ICON_COLOR = Object.freeze({
  recebimentos: '#4ADE80', // green-400
  pagamentos:   '#F87171', // red-400
  alertas:      '#FBBF24', // amber-400
  coberturas:   '#FB923C', // orange-400
  escalas:      '#38BDF8', // sky-400
  frases:       '#A78BFA', // violet-400 ("Mensagens")
  // Feature "Aniversários" (2026-07-24): cor própria (rosa/fúcsia), para não
  // se confundir visualmente com "Frase institucional" — mesmo `tone`
  // ('institucional') mas identidade de cor distinta, igual ao caso já
  // existente de Coberturas/Escalas (mesmo tone 'atencao', cores diferentes).
  aniversarios: '#F472B6', // pink-400
});

export const TONE_ICON_COLOR = Object.freeze({
  critico:       '#F87171', // red-400
  atencao:       '#FBBF24', // amber-400
  positivo:      '#4ADE80', // green-400
  neutro:        '#94A3B8', // slate-400
  institucional: '#A78BFA', // violet-400
});

/**
 * Resolve a cor do ícone de um widget: personalização do usuário (se
 * houver) → paleta semântica por widget → fallback por tom → cor
 * "muted" repassada pelo Header. Mesma ordem de prioridade de antes deste
 * hotfix, só a fonte da paleta mudou.
 */
export function resolverCorIconeWidget(widget, iconColorOverride, mutedColor) {
  // BUG-010 · Sprint 10D — a cor semântica por widget passou a viver na própria
  // definição (`WidgetRegistry.defaultSemanticColor`), fonte única. Antes havia
  // DUAS tabelas descrevendo a mesma coisa: esta (`WIDGET_ICON_COLOR`, por id) e
  // a esperada pelos testes de cores semânticas — que nunca chegou a existir no
  // código, deixando 3 testes vermelhos desde que foram escritos.
  //
  // `WIDGET_ICON_COLOR` fica como fallback para widgets que não vêm do
  // registry (ex.: mensagens personalizadas, id `msg-...`) e para
  // compatibilidade com quem ainda o importe. A ordem de precedência é
  // exatamente a de antes.
  return iconColorOverride
    || widget?.defaultSemanticColor
    || WIDGET_ICON_COLOR[widget?.id]
    || TONE_ICON_COLOR[widget?.tone]
    || mutedColor;
}
