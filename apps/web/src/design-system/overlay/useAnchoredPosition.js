/**
 * useAnchoredPosition.js — Posicionamento ancorado
 * ============================================================================
 * DS v1.0.0 · Fase 8 · ADR-DS-005.
 *
 * Fora do portal, "abaixo do campo" era `top-full` e o navegador resolvia.
 * Dentro do portal, a camada não tem mais o campo como pai — a posição vira
 * conta, e esta conta precisa de dono.
 *
 * Quatro comportamentos, e só quatro:
 *
 *   ANCORAR   coordenadas de viewport (`fixed`) alinhadas à borda do gatilho;
 *   LARGURA   por padrão, a MESMA largura da âncora, para o painel continuar
 *             parecendo parte do campo (`Select`, sempre foi assim). Um
 *             consumidor cuja camada tenha uma largura própria — não
 *             derivada do campo — pode pedir uma largura FIXA via
 *             `larguraDaCamada` (2026-07-31, achado da auditoria de Overlay:
 *             o calendário do `DatePicker` tem cabeçalho e grade de largura
 *             própria; forçar a largura do campo cortava/sobrepunha esse
 *             conteúdo sempre que o campo era mais estreito que o
 *             calendário — Dashboard/Contratos/Propostas). O Overlay
 *             continua agnóstico: não sabe o que é `Select` nem
 *             `DatePicker`, só aplica a regra que cada consumidor pede;
 *   INVERTER  se não cabe abaixo e cabe acima, abre para cima — a limitação
 *             que a Fase 7 aceitou (ADR-DS-004 · D44) e esta fase paga;
 *   SEGUIR    recalcula em rolagem e redimensionamento, porque `fixed` não
 *             acompanha o documento.
 *
 * MEDIÇÃO NO COMMIT CERTO (2026-07-31, auditoria de Overlay — "Causa 1"):
 * `OverlayPortal` resolve seu contêiner em efeito PRÓPRIO (`useEffect`,
 * primeiro passe sempre `null`) — só no commit SEGUINTE é que `createPortal`
 * de fato existe, e só aí a camada tem um nó real no DOM. O
 * `useLayoutEffect` abaixo mede no PRIMEIRO commit (o único que este hook
 * conhece por conta própria), sempre um passe cedo demais: o nó ainda não
 * existe, `scrollHeight` só pode dar 0, e a decisão de altura/inversão fica
 * presa a essa medição inválida até o próximo scroll/resize (se algum
 * acontecer). Dashboard/Contratos/Propostas cortavam o calendário por isso.
 *
 * A correção não troca a medição por polling, timer ou
 * `requestAnimationFrame` paliativo — nenhum deles sabe QUANDO o nó real
 * passa a existir, só torcem para adivinhar. `medirAoAnexar` (abaixo) é a
 * notificação que o próprio React já garante nesse exato instante: um ref
 * CALLBACK — ao contrário do objeto puro que este hook usava até aqui — é
 * chamado pelo React no momento em que o nó é de fato anexado ao DOM,
 * não importa qual componente da árvore causou essa montagem. Como
 * `OverlayPortal` é filho de quem chama este hook, seu commit de montagem
 * seria invisível para um efeito comum aqui — mas não para um ref que vive
 * exatamente no nó que está sendo anexado. Reaproveita `recalcular()` já
 * existente, sem nenhum mecanismo paralelo.
 *
 * COLISÃO HORIZONTAL (2026-07-31, DS-Overlay-03 — backlog da auditoria de
 * Overlay, autorizado após o Overlay vertical estar homologado): o mesmo
 * problema do INVERTER acima, no eixo perpendicular. Três situações, e só
 * três — mesma disciplina do resto do arquivo, nada configurável além disso:
 *
 *   1. Cabe alinhado à esquerda (o de sempre — `left` da camada = `left` da
 *      âncora): abre normalmente, nenhuma mudança de comportamento aqui.
 *   2. NÃO cabe alinhado à esquerda, mas cabe alinhado à direita (`right` da
 *      camada = `right` da âncora): "flip" horizontal — espelha o mesmo
 *      raciocínio do `inverter` vertical, só que da borda direita da âncora
 *      para a esquerda, em vez de baixo para cima.
 *   3. NÃO cabe em nenhum dos dois alinhamentos (âncora perto demais de uma
 *      borda, ou a própria janela mais estreita que a camada): "shift" —
 *      a camada desliza (sem esconder nem recortar) até caber inteira entre
 *      as duas bordas da viewport, com a mesma `FOLGA` de sempre. Se a
 *      camada for mais larga que a viewport menos as duas folgas (caso
 *      degenerado, largura de camada fixa numa tela minúscula), o shift
 *      converge para colar na borda esquerda com `FOLGA` — a única posição
 *      que minimiza o corte quando não existe nenhuma que o elimine.
 *
 * Não é um sistema de colisão genérico (não considera outras camadas, não
 * tem seta, não é configurável por consumidor) — só os três casos acima,
 * reaproveitando a mesma `FOLGA` e o mesmo formato de retorno de
 * `calcularPosicao`. `left`/`width` continuam os únicos campos que mudam;
 * `lado` (vertical) e a API pública de `useAnchoredPosition`/`useOverlay`
 * são as mesmas de antes — nenhum consumidor (`Select`, `DatePicker`) muda
 * uma linha.
 *
 * O que continua NÃO fazendo: seta apontando para a âncora, colisão com
 * outras camadas, estratégias de posicionamento configuráveis por
 * consumidor. Nada disso apareceu no problema real (nem na Wave 3, nem
 * nesta auditoria), e API maior do que o necessário é o que esta fase
 * também foi mandada evitar.
 */
import { useCallback, useLayoutEffect, useState } from 'react';

/** Folga mínima até a borda do viewport, para a camada nunca encostar. */
const FOLGA = 8;

/**
 * Valor default de `larguraDaCamada` — "a largura da camada é a da âncora",
 * o comportamento de sempre. Não é `'gatilho'`: a própria função recebe o
 * parâmetro chamado `ancora` (a infraestrutura de Overlay não conhece a
 * palavra "gatilho" — isso é vocabulário de quem consome, `Select` e
 * `DatePicker` cada um traduz por conta própria na sua fronteira, ver
 * `estiloDoPainel`/`painelRef` em `useListbox.js`/`useDatePickerPanel.js`).
 * Sentinela em vez de `undefined`: permite distinguir "não informado" de um
 * valor numérico calculado que por acaso dê `0`/`NaN`/`undefined`.
 */
const LARGURA_ACOMPANHA_ANCORA = 'ancora';

/**
 * @typedef {object} Posicao
 * @property {number} top
 * @property {number} left
 * @property {number} width      Largura da âncora, ou a largura fixa pedida
 *                                por `larguraDaCamada` — ver `calcularPosicao`.
 * @property {number} maxHeight  Espaço disponível no lado escolhido.
 * @property {'baixo'|'cima'} lado
 */

/**
 * Resolve o eixo horizontal — mesma disciplina do `inverter` vertical
 * (`calcularPosicao`, abaixo), aplicada ao eixo perpendicular: alinhado à
 * esquerda (padrão) → flip para alinhado à direita → shift (clamp dentro da
 * viewport). Função PURA e privada deste módulo — só `calcularPosicao` a
 * chama, mantém o contrato público de uma função só.
 *
 * `larguraDaJanela`/`ancora.right` ausentes (chamador antigo, de antes do
 * DS-Overlay-03) recaem no caso 1 sempre — `espacoDireita` vira `Infinity`,
 * que nunca é menor que uma `largura` finita — preservando exatamente
 * `left === ancora.left`, o único comportamento que existia antes desta
 * função existir. Não é um caso de erro: é o "sem informação de largura de
 * janela" da assinatura anterior de `calcularPosicao`.
 *
 * @param {{left:number,right:number}} ancora
 * @param {number} largura Largura já resolvida da camada (âncora ou fixa).
 * @param {number} [larguraDaJanela] `undefined` → sem colisão horizontal
 *   (chamador anterior ao DS-Overlay-03).
 * @returns {number} `left` final, sempre dentro de
 *   `[FOLGA, larguraDaJanela - largura - FOLGA]` quando essa faixa existe.
 */
function resolverEixoHorizontal(ancora, largura, larguraDaJanela) {
  const janelaConhecida = typeof larguraDaJanela === 'number' && Number.isFinite(larguraDaJanela);
  const espacoDireita = janelaConhecida ? larguraDaJanela - ancora.left - FOLGA : Infinity;
  if (largura <= espacoDireita) return ancora.left; // 1. cabe alinhado à esquerda — de sempre.

  const alinhadoADireita = ancora.right - largura;
  if (alinhadoADireita >= FOLGA) return alinhadoADireita; // 2. flip — alinha pela borda direita da âncora.

  // 3. shift — nem um nem outro alinhamento cabe (âncora colada numa borda,
  // ou a própria janela mais estreita que a camada). Desliza para dentro da
  // viewport; `Math.max` no limite superior cobre o caso degenerado (camada
  // mais larga que a janela menos as duas folgas) convergindo para `FOLGA`.
  const limiteDireito = Math.max(FOLGA, larguraDaJanela - largura - FOLGA);
  return Math.min(Math.max(ancora.left, FOLGA), limiteDireito);
}

/**
 * Calcula a posição a partir das medidas — função PURA, para o contrato
 * poder exercitar inversão e limite sem montar nada.
 *
 * @param {{top:number,bottom:number,left:number,right:number,width:number}} ancora
 *   `right` só é lido no caso 2 (flip) de `resolverEixoHorizontal` — chamador
 *   que não informa `janela.largura` nunca chega lá, então pode continuar
 *   omitindo `right` (compatibilidade com testes/chamadores anteriores ao
 *   DS-Overlay-03).
 * @param {number} alturaDaCamada
 * @param {{altura:number,largura?:number}} janela `largura` opcional —
 *   omitida, o eixo horizontal não colide com nada (`left` = sempre o da
 *   âncora), idêntico ao comportamento de antes do DS-Overlay-03.
 * @param {'ancora'|number} [larguraDaCamada] `'ancora'` (default) — a camada
 *   espelha a largura da âncora, comportamento de sempre (`Select`). Um
 *   número — a camada usa exatamente essa largura, fixa, independente da
 *   âncora ser mais estreita OU mais larga (`DatePicker`, ver
 *   `useDatePickerPanel.js`).
 * @returns {Posicao}
 */
export function calcularPosicao(ancora, alturaDaCamada, janela, larguraDaCamada = LARGURA_ACOMPANHA_ANCORA) {
  const espacoAbaixo = janela.altura - ancora.bottom - FOLGA;
  const espacoAcima = ancora.top - FOLGA;

  // Inverte só quando NÃO cabe abaixo e cabe melhor acima. Abrir para cima
  // sem necessidade desorienta: a lista some de onde o olho a espera.
  const inverter = alturaDaCamada > espacoAbaixo && espacoAcima > espacoAbaixo;

  const largura = larguraDaCamada === LARGURA_ACOMPANHA_ANCORA ? ancora.width : larguraDaCamada;

  return {
    left: resolverEixoHorizontal(ancora, largura, janela.largura),
    width: largura,
    lado: inverter ? 'cima' : 'baixo',
    top: inverter ? Math.max(FOLGA, ancora.top - alturaDaCamada) : ancora.bottom,
    maxHeight: Math.max(0, inverter ? espacoAcima : espacoAbaixo),
  };
}

/**
 * Mantém a camada colada à âncora enquanto estiver aberta.
 *
 * @param {object} params
 * @param {boolean} params.aberto
 * @param {React.RefObject<HTMLElement>} params.ancoraRef
 * @param {React.RefObject<HTMLElement>} params.camadaRef Objeto mutável
 *   convencional — continua existindo, e continua sendo o que `recalcular`
 *   lê. Quem ANEXA o nó ao DOM, porém, não deve mais usar este objeto
 *   diretamente: ver `medirAoAnexar` no retorno.
 * @param {'ancora'|number} [params.larguraDaCamada] Repassado a
 *   `calcularPosicao` — ver documentação lá. Default `'ancora'`, idêntico ao
 *   comportamento de sempre para quem não informar (`Select`).
 * @returns {{ posicao: Posicao|null, medirAoAnexar: (no: HTMLElement|null) => void }}
 *   `posicao` — `null` enquanto fechado. `medirAoAnexar` — ref CALLBACK que
 *   `useOverlay` repassa no lugar do `camadaRef` puro (ver documentação do
 *   arquivo, seção "MEDIÇÃO NO COMMIT CERTO").
 */
export function useAnchoredPosition({ aberto, ancoraRef, camadaRef, larguraDaCamada = LARGURA_ACOMPANHA_ANCORA }) {
  const [posicao, setPosicao] = useState(null);

  const recalcular = useCallback(() => {
    const ancora = ancoraRef.current;
    if (!ancora?.getBoundingClientRect) return;

    const retangulo = ancora.getBoundingClientRect();
    // Altura NATURAL da camada, não a já limitada: usar a limitada faria a
    // decisão de inverter depender do resultado da inversão anterior, e o
    // painel oscilaria entre os dois lados a cada rolagem.
    const alturaNatural = camadaRef.current?.scrollHeight ?? 0;

    setPosicao(
      calcularPosicao(
        {
          top: retangulo.top,
          bottom: retangulo.bottom,
          left: retangulo.left,
          right: retangulo.right,
          width: retangulo.width,
        },
        alturaNatural,
        { altura: window.innerHeight, largura: window.innerWidth },
        larguraDaCamada,
      ),
    );
  }, [ancoraRef, camadaRef, larguraDaCamada]);

  /**
   * Ref CALLBACK para anexar a camada — não o objeto `camadaRef` puro. A
   * diferença não é estilo: um objeto de ref (`useRef`) só guarda o nó, sem
   * avisar ninguém quando ele muda. Uma função de ref é chamada pelo próprio
   * React exatamente quando o nó é anexado ao DOM — e é chamada mesmo
   * quando quem causou essa montagem foi outro componente (`OverlayPortal`,
   * filho de quem usa este hook), porque React acompanha o NÓ, não o
   * componente que o declarou.
   *
   * Por isso resolve a Causa 1 sem `OverlayPortal` saber que este código
   * existe: no commit em que `OverlayPortal` finalmente troca `null` por
   * `createPortal(...)`, o nó real da camada passa a existir e este
   * callback dispara ali mesmo — a tempo de `recalcular()` medir o
   * `scrollHeight` verdadeiro ANTES do navegador pintar aquele commit, não
   * depois. Não há corte visível a corrigir depois: o painel só existe no
   * DOM a partir do commit em que a medição já está correta.
   *
   * `current` é espelhado no próprio callback (função é objeto, aceita
   * propriedade): quem lê `camadaRef.current` fora daqui (ex.: `Select`
   * rolando até a opção ativa, em `useListbox.js`) continua funcionando sem
   * saber que a montagem mudou de mecanismo.
   */
  const medirAoAnexar = useCallback(
    (no) => {
      camadaRef.current = no;
      medirAoAnexar.current = no;
      if (no) recalcular();
    },
    [camadaRef, recalcular],
  );

  // `useLayoutEffect` e não `useEffect`: posicionar depois da pintura faria a
  // camada aparecer no canto superior esquerdo por um quadro antes de saltar
  // para o lugar certo. Continua sendo a PRIMEIRA medição (cobre reabrir com
  // o mesmo nó já montado, e os listeners de rolagem/redimensionamento);
  // `medirAoAnexar` cobre especificamente o commit em que o nó passa a
  // existir pela primeira vez — as duas coexistem, nenhuma substitui a outra.
  useLayoutEffect(() => {
    if (!aberto) {
      setPosicao(null);
      return undefined;
    }

    recalcular();

    // `capture: true` alcança rolagem de qualquer ancestral, não só a do
    // documento — o ERP tem painéis roláveis, e o campo pode estar dentro de
    // um deles.
    window.addEventListener('scroll', recalcular, true);
    window.addEventListener('resize', recalcular);

    return () => {
      window.removeEventListener('scroll', recalcular, true);
      window.removeEventListener('resize', recalcular);
    };
  }, [aberto, recalcular]);

  return { posicao, medirAoAnexar };
}
