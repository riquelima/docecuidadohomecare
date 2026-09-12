/**
 * components/header/SmartHeaderTicker.jsx
 *
 * Fase 5 do Smart Header Center (Etapa 6 — "Animações", modos CONTÍNUOS
 * Bloomberg/Marquee). Ao contrário dos demais modos (que trocam 1 widget
 * por vez via `SmartHeaderAnimatedContent.jsx` + índice discreto de
 * `useSmartHeaderRotation`), estes dois modos concatenam TODOS os widgets
 * ativos numa única faixa que rola continuamente — nunca usam o índice de
 * rotação nem o timer de `RotationEngine` (Etapa 7: "Modo Bloomberg →
 * controlar velocidade de deslocamento", não velocidade de TROCA).
 *
 * Técnica: o conteúdo é duplicado dentro de uma faixa animada de 0% até o
 * fim de "1 cópia de largura" via `@keyframes smart-header-ticker-scroll`
 * (definido em `src/index.css`, reaproveitando a única técnica de animação
 * contínua do projeto — nenhuma biblioteca nova). `speedMs` (mesma
 * preferência de velocidade usada pelos modos discretos) controla a
 * DURAÇÃO de um ciclo completo — quanto menor, mais rápido o texto se
 * desloca (Etapa 7).
 *
 * Fase 5.4 ("o ticker não poderá possuir espaços vazios"): antes a faixa
 * era SEMPRE duplicada exatamente 1 vez (2 cópias, desloca -50%). Isso
 * gera um loop perfeito, mas só cobre visualmente o container inteiro
 * quando 2 cópias já são mais largas que ele — com poucos widgets ativos e
 * uma área central grande (Fase 5.4 — a região central agora é `1fr`),
 * sobrava espaço vazio à direita da faixa em qualquer instante do
 * deslocamento. Correção: mede a largura de 1 cópia (`faixaRef`) e a
 * largura do container (`containerRef`) via `ResizeObserver`, calcula
 * quantas cópias (N) são necessárias para que N×larguraFaixa nunca fique
 * menor que 2× a largura do container (`calcularRepeticoesTicker` — função
 * pura, testada isoladamente em `tickerFillCalculator.js`, onde está a
 * prova matemática completa da garantia "nunca há espaço vazio") e desloca
 * por exatamente `-100/N%` (a largura de 1 das N cópias) via a custom
 * property `--ticker-translate-fim`, lida pelo `@keyframes` em
 * `src/index.css`. O primeiro item da cópia seguinte já está posicionado
 * imediatamente após o último item da cópia atual dentro da MESMA faixa
 * (`flex` sem gap entre cópias) — nunca existe um intervalo entre uma
 * cópia e a próxima.
 *
 * Fase 5.1, Etapa 8 (Strategy Pattern): `trackRef`, opcional, é repassado
 * pela BloombergStrategy/MarqueeStrategy (`createTickerStrategy.js`) — é
 * nele que `start()`/`stop()` alternam `animationPlayState` para pausar a
 * rolagem quando a aba do navegador fica oculta (Etapa 9 — não gastar CPU
 * animando algo que ninguém está vendo). Sem `trackRef` (ex.: uso avulso
 * em teste), o componente funciona exatamente como antes.
 *
 * HOTFIX — PALETA SEMÂNTICA DOS ÍCONES (2026-07-20): a cor dos ícones
 * (antes `TONE_ICON_COLOR` local, duplicada de `SmartHeaderContent.jsx`)
 * passou a vir de `WidgetIconPalette.js` (fonte única, mesma paleta -400
 * vivos, para contraste sobre o fundo verde escuro) — ver aquele arquivo
 * para o detalhamento completo. Os ícones também ficaram ~10% maiores
 * (14px → 15px; 14×1,10=15,4, arredondado), com a mesma técnica de caixa
 * de layout inalterada + SVG centralizado por dentro, usada em
 * `SmartHeaderContent.jsx` — não altera a faixa/animação/medição do
 * ticker (`calcularRepeticoesTicker`, `useRepeticoesTicker`), só a
 * cor/tamanho visual do ícone de cada item.
 *
 * Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-02):
 * "verifica prefers-reduced-motion" já era PARCIALMENTE verdade antes
 * desta rodada — `src/index.css` já tem `@media (prefers-reduced-motion:
 * reduce) { .smart-header-ticker-track { animation: none; } }` (a
 * animação já para automaticamente para quem tem a preferência do SO
 * ativada). O que faltava — e é o que este hotfix adiciona — é um
 * CONTROLE DE PAUSA acessível ao usuário final, independente da
 * preferência do SO (WCAG 2.2.2 "Pause, Stop, Hide" exige um mecanismo
 * assim para conteúdo em movimento automático com mais de 5s de duração,
 * já que nem todo usuário com sensibilidade a movimento tem a preferência
 * do SO configurada). Botão local (`pausadoPeloUsuario`) aplica a classe
 * `smart-header-ticker-track--pausado-manual` (`!important` em
 * `index.css`) — nunca escreve na MESMA propriedade inline que
 * `createTickerStrategy.jsx` já controla via `animationPlayState`
 * (pausa por aba oculta, Etapa 9), evitando qualquer disputa entre os
 * dois mecanismos: a classe (CSS) sempre vence sobre o inline (sem
 * `!important`) quando ambos concorrem, então a pausa manual do usuário
 * nunca é revertida silenciosamente quando a aba volta a ficar visível.
 * `elementoRef`/`trackRef`/`start()`/`stop()` (comportamento funcional do
 * Smart Header) permanecem exatamente como estavam — nenhuma alteração.
 */
import React, { useMemo, useRef, useState, useEffect } from 'react';
import * as Icons from 'lucide-react';
import { Pause, Play } from 'lucide-react';
import { calcularRepeticoesTicker } from '@/lib/smartHeader/tickerFillCalculator';
import { resolverCorIconeWidget } from '@/lib/smartHeader/WidgetIconPalette';
import { ICON_SIZE_PADRAO } from '@/lib/header/iconScale';

// HOTFIX (2026-07-20) — caixa de layout do ícone continua exatamente
// `h-3.5 w-3.5` (14×14px, o mesmo espaço de sempre no `gap-2` da faixa).
// Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-07):
// 15px substituído pela escala compartilhada do Header (`lib/header/
// iconScale.js`) — 16px ("Padrão"); o SVG continua centralizado por
// dentro via posicionamento absoluto, caixa inalterada.
const TAMANHO_ICONE_TICKER = ICON_SIZE_PADRAO;

// ÍCONE POR IMAGEM (2026-08-02): ver comentário completo em
// `SmartHeaderContent.jsx` (`TAMANHO_ICONE_LOGO_CHIP`) — o chip de fundo em
// gradiente foi removido a pedido do cliente no mesmo dia; o tamanho
// (36px, correção do "borrão" relatado) foi mantido, não depende do chip.
// Só o ramo de imagem usa este tamanho — o ramo Lucide (`Icon`, abaixo)
// continua 16px/`h-3.5 w-3.5`, como sempre.
const TAMANHO_ICONE_LOGO_CHIP_TICKER = 36;

function Item({ widget, textColor, mutedColor, separador, iconColor: iconColorOverride, separatorColor }) {
  // eslint-disable-next-line import/namespace -- acesso computado ao namespace do lucide-react (nome do ícone vem do WidgetRegistry em runtime)
  const Icon = widget.icon ? Icons[widget.icon] : null;
  const iconColor = resolverCorIconeWidget(widget, iconColorOverride, mutedColor);
  const corTexto = widget.textColorOverride || textColor;
  return (
    <span className="inline-flex items-center gap-2 shrink-0">
      {widget.iconImage ? (
        // ÍCONE POR IMAGEM (2026-08-02) — ver SmartHeaderContent.jsx para o
        // comentário completo. Caixa própria (não mais equivalente à do
        // ícone Lucide) — o tamanho é o do próprio ícone (36px), sem chip
        // de fundo (removido a pedido do cliente).
        <span className="relative inline-flex shrink-0 items-center justify-center">
          <img src={widget.iconImage} alt="" className="block object-contain" style={{ width: TAMANHO_ICONE_LOGO_CHIP_TICKER, height: TAMANHO_ICONE_LOGO_CHIP_TICKER }} aria-hidden="true" />
        </span>
      ) : Icon && (
        <span className="relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center">
          <Icon size={TAMANHO_ICONE_TICKER} className="absolute" style={{ color: iconColor }} aria-hidden="true" />
        </span>
      )}
      <span className="text-sm whitespace-nowrap" style={{ color: corTexto, fontWeight: widget.tone === 'critico' ? 600 : 500 }}>
        {widget.texto}
      </span>
      <span
        aria-hidden="true"
        className="mx-3"
        style={{ color: separatorColor || mutedColor, opacity: separatorColor ? 1 : 0.4 }}
      >
        {separador}
      </span>
    </span>
  );
}

/**
 * Mede a largura de 1 cópia da faixa e do container via `ResizeObserver` e
 * recalcula `calcularRepeticoesTicker` sempre que qualquer uma mudar
 * (conteúdo dos widgets muda, janela redimensiona, Preview x Header real
 * têm larguras diferentes — tudo cai no mesmo cálculo, sem casos especiais).
 * Sem `ResizeObserver` (ambiente sem suporte) ou antes da 1ª medição válida,
 * devolve 2 — o mesmo fallback do CSS (`--ticker-translate-fim` default
 * `-50%`), preservando o comportamento anterior até a medição real chegar.
 */
function useRepeticoesTicker(containerRef, faixaRef, dependencias) {
  const [repeticoes, setRepeticoes] = useState(2);

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    if (!containerRef.current || !faixaRef.current) return undefined;

    const medir = () => {
      const larguraFaixa = faixaRef.current?.scrollWidth || 0;
      const larguraContainer = containerRef.current?.clientWidth || 0;
      setRepeticoes(calcularRepeticoesTicker(larguraFaixa, larguraContainer));
    };

    medir();
    const observer = new ResizeObserver(medir);
    observer.observe(containerRef.current);
    observer.observe(faixaRef.current);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencias);

  return repeticoes;
}

const SmartHeaderTicker = ({ widgets, variant = 'bloomberg', speedMs = 8000, textColor, mutedColor, trackRef, iconColor, separatorColor }) => {
  const separador = variant === 'bloomberg' ? '•' : '·';
  // Bloomberg: passagem inteira em `speedMs`. Marquee: 1.5x mais devagar
  // (leitura mais tranquila) — mesma preferência de velocidade, semânticas
  // diferentes por design (Etapa 6 trata os dois como modos distintos).
  // Independe de `repeticoes` (Fase 5.4) — representa sempre o tempo para
  // deslocar 1 cópia de largura, não importa quantas cópias existem no DOM.
  const duracaoS = Math.max(4, (speedMs / 1000) * (variant === 'marquee' ? 1.5 : 1)) * widgets.length;

  const containerRef = useRef(null);
  const faixaRef = useRef(null);
  const [pausadoPeloUsuario, setPausadoPeloUsuario] = useState(false);

  const faixa = useMemo(() => (
    <>
      {widgets.map((w, i) => (
        <Item key={`${w.id}-${i}`} widget={w} textColor={textColor} mutedColor={mutedColor} separador={separador}
          iconColor={iconColor} separatorColor={separatorColor} />
      ))}
    </>
  ), [widgets, textColor, mutedColor, separador, iconColor, separatorColor]);

  const repeticoes = useRepeticoesTicker(containerRef, faixaRef, [widgets, variant]);
  const translateFimPercent = -(100 / repeticoes);

  if (!widgets.length) return null;

  const corBotaoPausa = iconColor || mutedColor || textColor;

  return (
    <div className="flex items-center gap-1 w-full min-w-0">
      {/* REVERSÃO (2026-08-02) do ajuste "centralizar o text tracker" aplicado
          mais cedo nesta mesma data: aquele `flex justify-center` somava um
          offset estático de `(largura do container − largura da faixa) / 2`
          à posição de repouso da faixa. Como a faixa é sempre bem mais larga
          que o container (garantia da Fase 5.4 — `calcularRepeticoesTicker`
          calcula N cópias para que N×larguraFaixa nunca fique menor que
          2×largura do container), esse offset é um valor bem negativo, e ele
          SOMAVA com o `translateX` já animado pelo `@keyframes`. Resultado
          medido ao vivo: perto do fim de cada volta o trecho que o container
          tentava exibir ultrapassava o fim físico do conteúdo renderizado
          (só existem N cópias) — aparecia um vazio — e ao reiniciar o loop
          (salto de `-100/N%` de volta a `0%`) o mesmo offset fazia o reinício
          cair no MEIO de uma cópia em vez do início real do 1º widget — os
          dois sintomas relatados pelo usuário (intervalo vazio após "frase
          personalizada" + "Pacientes sem cobertura" reaparecendo já no meio
          da rolagem). O cenário que motivava a centralização ("sobra espaço
          vazio à direita quando tem poucos widgets") já é coberto pela
          garantia de preenchimento acima e não deveria ocorrer em regime
          estável no ticker — por isso a reversão não reintroduz aquele
          problema. `shrink-0` na faixa (abaixo) é mantido — não tem relação
          com a centralização, continua necessário para a faixa não encolher
          abaixo do próprio `max-content` dentro do flex. */}
      <div
        ref={containerRef}
        className="min-w-0 flex-1 overflow-hidden"
        role="status"
        aria-live="off"
        aria-label="Faixa de indicadores em rolagem contínua"
      >
        <div
          ref={trackRef}
          className={`flex items-center shrink-0 smart-header-ticker-track${pausadoPeloUsuario ? ' smart-header-ticker-track--pausado-manual' : ''}`}
          style={{ animationDuration: `${duracaoS}s`, '--ticker-translate-fim': `${translateFimPercent}%` }}
          data-testid="smart-header-ticker-track"
          data-repeticoes={repeticoes}
        >
          {/* Fase 5.4 — 1ª cópia é a única medida (`faixaRef`); as demais
              (`repeticoes - 1`) são cópias `aria-hidden` idênticas, só para
              preencher visualmente sem espaço vazio (mesmo padrão de
              acessibilidade que a duplicação única já usava: o conteúdo real
              é lido 1 vez pelo `role="status"`/`aria-label` do container). */}
          <span ref={faixaRef} className="flex items-center shrink-0">
            {faixa}
          </span>
          {Array.from({ length: Math.max(0, repeticoes - 1) }).map((_, i) => (
            <span key={`copia-${i}`} className="flex items-center shrink-0" aria-hidden="true">
              {faixa}
            </span>
          ))}
        </div>
      </div>
      {/* HDR-02 — controle de pausa manual, independente da preferência de
          SO (que já é respeitada via CSS, ver comentário do arquivo).
          Ajuste 2026-08-01/02 (pedido do usuário — "descolar da faixa de
          texto do ticker", ajustado em incrementos até "13px no total"):
          `marginLeft: 9` somado ao `gap-1` (4px) já existente no container
          pai — 4 + 9 = 13px de distância entre a faixa de texto e o botão.
          Reaplicado em 2026-08-02: esse ajuste tinha sumido do arquivo em
          algum momento anterior (o usuário percebeu e pediu de volta) —
          nenhuma outra propriedade do botão/layout foi tocada, só este
          `marginLeft`. */}
      <button
        type="button"
        onClick={() => setPausadoPeloUsuario((p) => !p)}
        aria-pressed={pausadoPeloUsuario}
        aria-label={pausadoPeloUsuario ? 'Retomar rolagem dos indicadores' : 'Pausar rolagem dos indicadores'}
        title={pausadoPeloUsuario ? 'Retomar rolagem' : 'Pausar rolagem'}
        data-testid="smart-header-ticker-pause"
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current"
        style={{ color: corBotaoPausa, marginLeft: 11 }}
      >
        {pausadoPeloUsuario ? <Play size={ICON_SIZE_PADRAO} aria-hidden="true" /> : <Pause size={ICON_SIZE_PADRAO} aria-hidden="true" />}
      </button>
    </div>
  );
};

export default SmartHeaderTicker;
