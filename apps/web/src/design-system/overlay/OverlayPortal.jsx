/**
 * OverlayPortal.jsx — Saída da árvore de renderização
 * ============================================================================
 * DS v1.0.0 · Fase 8 · ADR-DS-005.
 *
 * O PROBLEMA REAL QUE ISTO RESOLVE (Wave 3 · §9.2): o `Select` dentro de uma
 * NodeView do TipTap. O painel ficava dentro da região `contenteditable`, e o
 * editor tratava a lista de opções como conteúdo editável — intercepta
 * ponteiro, gerencia seleção e cursor. Nenhuma quantidade de CSS resolve
 * isso: o painel precisa sair da árvore.
 *
 * Também resolve o clássico "painel cortado": um ancestral com `overflow:
 * hidden` recorta um filho posicionado, e o ERP tem vários (cards, painéis
 * roláveis, células de tabela).
 *
 * O contêiner é ÚNICO e vive no `<body>`. Não é criado por camada: várias
 * camadas são filhas do mesmo nó, e a ordem em que foram anexadas decide
 * quem pinta por cima — é por isso que a pilha não faz conta de z-index.
 *
 * O contêiner não tem estilo. Cada camada se posiciona sozinha, em
 * coordenadas de viewport (`position: fixed`), então um contêiner com
 * geometria própria só atrapalharia.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const ID_CONTEINER = 'ds-overlay-root';

/**
 * Devolve o contêiner do portal, criando-o na primeira chamada.
 *
 * Nunca é removido do DOM: um nó vazio no `<body>` não custa nada, e
 * removê-lo abriria uma corrida entre a última camada a fechar e a próxima a
 * abrir. `null` fora do navegador.
 */
export function obterConteinerDeOverlay() {
  if (typeof document === 'undefined') return null;

  const existente = document.getElementById(ID_CONTEINER);
  if (existente) return existente;

  const criado = document.createElement('div');
  criado.id = ID_CONTEINER;
  // Marca de origem: quem inspecionar o DOM sabe de onde o nó veio.
  criado.setAttribute('data-ds-overlay-root', 'true');

  /**
   * A ÚNICA declaração do contêiner, e ela não é geometria — é a recusa a
   * herdar inércia (Wave 4.5).
   *
   * O `Dialog` do Radix, ainda usado por parte do ERP, torna a página inteira
   * inerte enquanto está aberto: escreve `pointer-events: none` no `<body>` e
   * devolve `auto` só ao próprio conteúdo. Este contêiner é irmão desse
   * conteúdo, não filho — então herdava a inércia e o painel do `Select`
   * aparecia na tela sem aceitar clique. Medido, não suposto: com um Dialog
   * do Radix aberto, `getComputedStyle(raiz).pointerEvents` dava `none`.
   *
   * `auto` não devolve interação a nada além do que está DENTRO do portal: o
   * contêiner não tem altura (nenhum filho seu participa do fluxo — todos são
   * `position: fixed`), então não intercepta nada por conta própria.
   */
  criado.style.pointerEvents = 'auto';

  document.body.appendChild(criado);
  return criado;
}

/**
 * Renderiza os filhos fora da árvore de quem chamou.
 *
 * O contêiner é resolvido em efeito, não na renderização: no primeiro passe
 * do servidor (ou de um ambiente sem DOM) não há `document`, e tocar nele ali
 * quebraria a hidratação.
 *
 * @param {{ children: React.ReactNode }} props
 */
export function OverlayPortal({ children }) {
  const [conteiner, setConteiner] = useState(null);

  useEffect(() => {
    setConteiner(obterConteinerDeOverlay());
  }, []);

  if (!conteiner) return null;
  return createPortal(children, conteiner);
}

