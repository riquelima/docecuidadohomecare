/**
 * lib/smartHeader/tickerFillCalculator.js
 *
 * Fase 5.4, "Modo Bloomberg — o ticker não poderá possuir espaços vazios".
 *
 * CAUSA RAIZ do relato: a implementação anterior (`SmartHeaderTicker.jsx`)
 * duplicava a faixa de conteúdo exatamente 1 vez ([A][A]) e animava um
 * deslocamento de -50% (metade da largura total de 2 cópias). Isso produz
 * um LOOP matematicamente perfeito (nenhum salto visível na transição) —
 * mas só cobre visualmente o container inteiro quando a largura total das 2
 * cópias já é maior que a largura visível do container. Quando o conteúdo
 * ativo é curto (poucos widgets) e o Smart Header tem uma área central
 * larga disponível (Fase 5.4 — a região central agora é `1fr`, ocupando
 * TODO o espaço sobrando), a faixa de 2 cópias pode ser mais estreita que o
 * container — sobra espaço vazio à direita da faixa em qualquer instante do
 * deslocamento, porque a caixa da faixa (`width:max-content`) nunca chega a
 * preencher o container, não importa a posição do `transform`.
 *
 * CORREÇÃO: em vez de sempre 2 cópias, calcular quantas cópias (N) são
 * necessárias para que a largura total da faixa (N × larguraFaixa) seja
 * SEMPRE pelo menos 2x a largura visível do container. Prova de que isso
 * elimina o espaço vazio em qualquer instante do deslocamento:
 *
 *   - As N cópias são todas idênticas — deslocar a faixa por exatamente 1
 *     cópia de largura (`-100/N %` do total) devolve o mesmo estado visual
 *     do início (loop perfeito, mesma técnica de sempre, só generalizada
 *     para N cópias em vez de fixo em 2).
 *   - Se a largura total (N × larguraFaixa) >= 2 × larguraContainer, então
 *     em QUALQUER ponto do deslocamento (de 0 até 1 cópia de largura), a
 *     quantidade de conteúdo à direita do início da janela visível nunca
 *     cai abaixo de 1 largura de container inteira — ou seja, a janela
 *     visível está sempre 100% coberta por conteúdo real, nunca por vazio.
 *
 * Função pura — sem DOM, testável isoladamente. O componente
 * (`SmartHeaderTicker.jsx`) mede `larguraFaixa`/`larguraContainer` via
 * `ResizeObserver` e chama esta função a cada mudança de tamanho.
 *
 * @param {number} larguraFaixa - largura (px) de UMA cópia da faixa de conteúdo.
 * @param {number} larguraContainer - largura (px) visível do container do ticker.
 * @returns {number} quantidade de cópias a renderizar (sempre >= 2 — nunca
 *   menos que o mínimo necessário para o loop seamless funcionar mesmo sem
 *   medição válida ainda, ex.: antes do 1º `ResizeObserver` disparar).
 */
export function calcularRepeticoesTicker(larguraFaixa, larguraContainer) {
  if (!Number.isFinite(larguraFaixa) || larguraFaixa <= 0) return 2;
  if (!Number.isFinite(larguraContainer) || larguraContainer <= 0) return 2;

  const necessarias = Math.ceil((larguraContainer * 2) / larguraFaixa);
  return Math.max(2, necessarias);
}
