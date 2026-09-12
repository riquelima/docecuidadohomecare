/**
 * useFocusTrap.js — Foco preso dentro da camada modal
 * ============================================================================
 * DS v1.0.0 · Fase 9 · ADR-DS-006.
 *
 * POR QUE ISTO MORA AQUI, e não em `overlay/`:
 *
 * A Fase 8 construiu a infraestrutura de camada e deixou a armadilha de foco
 * de fora, com justificativa escrita (ADR-DS-005 · D53): prender o `Tab` numa
 * camada NÃO-modal é defeito de acessibilidade, não recurso. O `Select`
 * mantém o foco no gatilho o tempo todo e nada deve prendê-lo.
 *
 * Prender foco é propriedade do que é **modal** — e modal é este componente.
 * Por isso o gancho é da família Dialog, e a infraestrutura segue intocada.
 *
 * O que ele faz, e é o mínimo que o APG exige de um `aria-modal`:
 *   • leva o foco para dentro ao abrir;
 *   • faz `Tab` e `Shift+Tab` circularem dentro do painel;
 *   • nunca deixa o foco escapar para o fundo, que está inerte.
 *
 * A devolução do foco ao fechar NÃO é daqui: é `useFocusRestore`, da
 * infraestrutura, e o `Dialog` a consome via `useOverlay`.
 */
import { useEffect } from 'react';

/**
 * Elementos que podem receber foco. `[hidden]` e `disabled` ficam de fora
 * pelo seletor; o resto é filtrado por visibilidade, porque um controle
 * dentro de uma aba escondida ainda casa com o seletor.
 */
const FOCAVEIS = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Focáveis visíveis dentro da raiz.
 *
 * A checagem de visibilidade **não** usa `offsetParent`, que seria o teste
 * mais preciso num navegador: o jsdom não calcula layout e devolve `null`
 * para tudo, então a armadilha se comportaria de um jeito em teste e de outro
 * em produção — o pior dos dois mundos. `hidden`, `aria-hidden`, `inert` e
 * `visibility` são avaliados igual nos dois ambientes.
 *
 * A troca: um controle escondido por um ancestral com `display: none` passa
 * pelo filtro. Na prática isso não acontece dentro de um diálogo aberto, e
 * pagar com divergência entre teste e produção seria pior.
 *
 * @param {HTMLElement} raiz
 */
function focaveisDe(raiz) {
  return [...raiz.querySelectorAll(FOCAVEIS)].filter((el) => {
    if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') return false;
    if (el.closest('[inert]')) return false;
    const estilo = typeof window !== 'undefined' ? window.getComputedStyle(el) : null;
    return !estilo || (estilo.visibility !== 'hidden' && estilo.display !== 'none');
  });
}

/**
 * Recebe o NÓ, não uma ref. A diferença importa: o `OverlayPortal` resolve
 * seu contêiner em efeito, então no primeiro render depois da abertura o
 * painel ainda não existe. Uma ref não avisa quando é preenchida — o efeito
 * rodaria com `null` e o foco nunca entraria. Com o nó em estado, o efeito
 * roda de novo assim que o painel monta.
 *
 * @param {object} params
 * @param {boolean} params.ativo
 * @param {HTMLElement|null} params.painel
 * @param {React.RefObject<HTMLElement>} [params.focoInicialRef]
 *   Controle que deve receber o foco ao abrir. Sem ele, vai para o primeiro
 *   focável; sem nenhum focável, para o próprio painel.
 */
export function useFocusTrap({ ativo, painel, focoInicialRef }) {
  // Foco inicial em efeito próprio: ele roda uma vez por abertura, enquanto o
  // listener de `Tab` precisa reavaliar a lista a cada tecla (o conteúdo do
  // diálogo muda).
  useEffect(() => {
    if (!ativo || !painel) return;
    const alvo = focoInicialRef?.current ?? focaveisDe(painel)[0] ?? painel;
    alvo.focus();
  }, [ativo, painel, focoInicialRef]);

  useEffect(() => {
    if (!ativo || !painel) return undefined;

    const aoTeclar = (evento) => {
      if (evento.key !== 'Tab') return;

      const focaveis = focaveisDe(painel);
      if (!focaveis.length) {
        // Diálogo sem nenhum controle: o `Tab` não tem para onde ir, e
        // deixá-lo sair levaria o foco para o fundo inerte.
        evento.preventDefault();
        return;
      }

      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      const atual = document.activeElement;

      // Foco fora do painel (chegou por script ou pelo `Tab` do navegador
      // antes de este listener existir): traz de volta.
      if (!painel.contains(atual)) {
        evento.preventDefault();
        (evento.shiftKey ? ultimo : primeiro).focus();
        return;
      }

      if (evento.shiftKey && atual === primeiro) {
        evento.preventDefault();
        ultimo.focus();
        return;
      }
      if (!evento.shiftKey && atual === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    };

    document.addEventListener('keydown', aoTeclar, true);
    return () => document.removeEventListener('keydown', aoTeclar, true);
  }, [ativo, painel]);
}
