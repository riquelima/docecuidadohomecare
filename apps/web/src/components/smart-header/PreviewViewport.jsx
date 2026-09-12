/**
 * components/smart-header/PreviewViewport.jsx
 *
 * Fase 5.3, Etapa 5 ("Preview encapsulado"). Corrige a regressão relatada
 * e confirmada manualmente: ao selecionar Bloomberg, o Preview extrapolava
 * seus limites e o MODAL INTEIRO perdia a estrutura (botão Salvar sumia).
 *
 * CAUSA RAIZ: `SmartHeaderTicker.jsx` já tinha `overflow-hidden` no seu
 * próprio wrapper — isso clipa a RENDERIZAÇÃO visual, mas não impede que o
 * tamanho INTRÍNSECO do conteúdo (a faixa de texto concatenada, duplicada
 * 2x para o loop contínuo — bem mais larga que qualquer largura visível)
 * seja usado pelo algoritmo de layout do flex/grid ancestral para calcular
 * a largura "natural" da árvore. Como o `DialogContent` do modal (Radix,
 * `dialog.jsx`) não tinha altura/largura travadas, o navegador podia usar
 * esse tamanho intrínseco para redimensionar o PRÓPRIO modal — quebrando a
 * estrutura, empurrando o rodapé (Cancelar/Salvar) para fora da área
 * visível.
 *
 * CORREÇÃO (técnica padrão para "escapar" do dimensionamento intrínseco):
 * `position:relative` + altura/largura fixas + `overflow:hidden` no
 * VIEWPORT, com o conteúdo real dentro de um filho `position:absolute`.
 * Um elemento `position:absolute` é retirado do fluxo normal — o
 * navegador NUNCA usa o tamanho dele para calcular o tamanho de nenhum
 * ancestral em fluxo normal (grid/flex). O "containing block" dele passa
 * a ser o próprio `PreviewViewport` (o ancestral posicionado mais
 * próximo), cuja largura/altura são fixas por CSS, não por conteúdo. Por
 * construção, nada dentro do Preview — Bloomberg incluído — pode jamais
 * alterar o tamanho do modal, não importa quão largo o conteúdo interno
 * seja (Etapa 6 — "nenhuma animação poderá ultrapassar seus limites").
 */
import React from 'react';

const PreviewViewport = ({ children, height = 56, className = '', ...rest }) => (
  <div
    className={`relative w-full overflow-hidden rounded-md border border-border bg-muted/30 ${className}`}
    style={{ height }}
    data-testid="preview-viewport"
    {...rest}
  >
    <div className="absolute inset-0 flex items-center justify-center px-4 overflow-hidden">
      {children}
    </div>
  </div>
);

export default PreviewViewport;
