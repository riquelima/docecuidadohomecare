/**
 * components/header/SmartHeader.jsx
 *
 * Container do Smart Header Center — Fase 3, ETAPA 1/8. Ponte entre o
 * ViewModel (via `useSmartHeaderData`, que por sua vez é o único ponto
 * autorizado a tocar Providers/Engine) e a renderização burra
 * (`SmartHeaderContent`) + rotação (`SmartHeaderRotation`).
 *
 * Fica no espaço reservado entre Breadcrumb e o card do usuário —
 * `Header.jsx` só posiciona este componente na coluna central de um CSS
 * Grid `1fr auto 1fr` (Fase 2); todo o resto (o que mostrar, quando trocar)
 * é responsabilidade deste arquivo e dos hooks que ele usa.
 *
 * Fase 5 (Smart Header — UX, Personalização e Consolidação):
 *   Etapa 2 — ON/OFF global: `enabled:false` (vindo de `useSmartHeaderData`,
 *     que já nem observa Providers nesse caso) faz este componente devolver
 *     `null` cedo — a coluna central do Grid simplesmente colapsa a 0
 *     (placeholder vazio que preserva o layout, mesma garantia da Fase 2).
 *   Etapa 5 — Personalização visual: `resolverEstiloPainel()`
 *     (`lib/smartHeader/PersonalizationRegistry.js`, puro) calcula
 *     className/estilo do wrapper a partir de `preferences.smartHeader`.
 *
 * Fase 5.1, Etapa 8 (Strategy Pattern): a escolha "ticker vs. transição
 * discreta" deixou de ser um if/else aqui dentro — cada animação é uma
 * estratégia (`lib/smartHeader/animationStrategies/`) com `render()` (o que
 * já existia) e agora também `start()/stop()/cleanup()` de verdade: as
 * estratégias contínuas (Bloomberg/Marquee) pausam a rolagem quando a aba
 * do navegador fica oculta (`document.visibilitychange`) — ganho real de
 * performance (Etapa 9), não só reorganização de código. `mode==='estatico'`
 * sempre usa `StaticStrategy` (swap sem nenhuma transição) — decisão de
 * design já documentada em `SmartHeaderBehaviorSection.jsx`: o seletor de
 * Animação só se aplica quando `mode==='rotacao'`.
 *
 * Fase 5.2, Etapa 3 ("Frase personalizada — Fixar como destaque"):
 * `fixedMessages` (vindo de `useSmartHeaderData`, resolvido por
 * `SmartHeaderEngine`/`CustomMessageWidget.js`) é renderizado num bloco
 * fixo à esquerda do conteúdo rotativo/ticker — nunca entra no pool de
 * rotação, nunca é afetado pela estratégia de animação escolhida. Pode
 * aparecer sozinho (nenhum outro widget ativo) ou junto com o conteúdo
 * rotativo normal.
 * Fase 5.2, Etapa 4 ("Cor das letras"): `iconColorOverride`/
 * `separatorColorOverride`, calculados por `resolverEstiloPainel` junto com
 * `textColorOverride` (já existente), repassados a toda a cadeia de
 * estratégias via `ctxEstrategia`.
 */
import React, { useMemo, useEffect, useRef } from 'react';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useSmartHeaderData } from '@/hooks/useSmartHeaderData';
import { useSmartHeaderRotation } from './SmartHeaderRotation';
import { isAnimacaoContinua } from '@/lib/smartHeader/AnimationRegistry';
import { resolverEstiloPainel } from '@/lib/smartHeader/PersonalizationRegistry';
import { getStrategy, StaticStrategy } from '@/lib/smartHeader/animationStrategies';
import SmartHeaderPanelBody from './SmartHeaderPanelBody';
import { useSmartHeaderRotationFreeze } from './SmartHeaderRotationFreezeContext';

function usePrefereSistemaEscuro() {
  return useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  }, []);
}

/**
 * Ciclo de vida da estratégia ativa (Etapa 8): start() ao montar/trocar,
 * cleanup() ao desmontar/trocar, e — só para estratégias contínuas —
 * stop()/start() acompanhando a visibilidade da aba (Etapa 9). Para
 * estratégias discretas isso é 3 no-ops documentados (ver
 * `createDiscreteStrategy.js`) — chamado do mesmo jeito, por uniformidade
 * de contrato (nenhum "if é contínuo" espalhado pela camada visual).
 *
 * REFINAMENTO DA TRANSIÇÃO — "congelar rotação" (2026-08-04): `frozen`
 * (default `false`) é um segundo motivo, independente da aba oculta, para
 * pausar/retomar — a troca Smart Header ↔ Busca Global
 * (`SmartHeaderRotationFreezeContext.js`). Efeito PRÓPRIO, separado do de
 * cima de propósito: o de cima só deve re-executar quando a ESTRATÉGIA
 * muda (troca de animação/mount real) — ele termina chamando `cleanup()`,
 * que é teardown de verdade (remove o listener de `visibilitychange`).
 * Congelar/descongelar é só um PAUSE (mesmo `stop()`/`start()` que a
 * visibilidade da aba já usa) — nunca deve disparar `cleanup()`, senão a
 * cada abrir/fechar da busca o listener seria removido e recriado à toa.
 */
function useAnimationStrategyLifecycle(estrategia, ctx, frozen = false) {
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  useEffect(() => {
    if (!estrategia) return undefined;
    estrategia.start(ctxRef.current);

    let removerListener;
    if (estrategia.continuo && typeof document !== 'undefined') {
      const aoMudarVisibilidade = () => {
        if (document.hidden) estrategia.stop(ctxRef.current);
        else estrategia.start(ctxRef.current);
      };
      document.addEventListener('visibilitychange', aoMudarVisibilidade);
      removerListener = () => document.removeEventListener('visibilitychange', aoMudarVisibilidade);
    }

    return () => {
      removerListener?.();
      estrategia.cleanup({ ...ctxRef.current, removerListenerVisibilidade: removerListener });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estrategia]);

  useEffect(() => {
    if (!estrategia) return undefined;
    if (frozen) estrategia.stop(ctxRef.current);
    else estrategia.start(ctxRef.current);
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estrategia, frozen]);
}

const SmartHeader = ({ textColor, mutedColor }) => {
  const { preferences } = usePreferences();
  const { widgets, mode, speedMs, animation, enabled, loading, avancarFrase, fixedMessages } = useSmartHeaderData();

  // REFINAMENTO DA TRANSIÇÃO — "congelar rotação" (2026-08-04): lido via
  // Context (não prop) — ver `SmartHeaderRotationFreezeContext.js` para o
  // motivo (a instância que está SAINDO durante a transição não recebe mais
  // props novas do pai, mas continua recebendo atualizações de Context).
  // Fora de `HeaderCenterRegion.jsx` (testes isolados, preview do modal de
  // configurações), o valor default (`false`) preserva o comportamento de
  // sempre.
  const frozen = useSmartHeaderRotationFreeze();

  // "Alertas interrompem rotação" (ETAPA 3, Fase 3) — preferência lida
  // diretamente da cadeia já resolvida (nunca hardcoded); default true
  // preserva o comportamento RB-001 original quando o usuário nunca
  // configurou nada.
  const alertasInterrompemRotacao = preferences.smartHeader?.alertasInterrompemRotacao ?? true;

  const modoEstatico = mode === 'estatico';
  const continuo = !modoEstatico && isAnimacaoContinua(animation);
  // Continuo ou Estático: nunca aciona o timer discreto — Etapa 9 (zero
  // timer supérfluo). Estático já era assim; a Fase 5.1 só deixou explícito
  // que também é assim quando a ANIMAÇÃO (não o modo) é contínua.
  const modoEfetivoParaRotacaoDiscreta = (continuo || modoEstatico) ? 'estatico' : mode;

  const { atual, index } = useSmartHeaderRotation(
    widgets,
    { mode: modoEfetivoParaRotacaoDiscreta, speedMs, alertasInterrompemRotacao, paused: frozen },
    { onLap: avancarFrase },
  );

  const sistemaEhEscuro = usePrefereSistemaEscuro();
  const { wrapperClassName, wrapperStyle, textColorOverride, iconColorOverride, separatorColorOverride } = useMemo(
    () => resolverEstiloPainel(preferences.smartHeader, { sistemaEhEscuro }),
    [preferences.smartHeader, sistemaEhEscuro],
  );

  const elementoRef = useRef(null);
  const corTexto = textColorOverride ?? textColor;
  const corMuted = mutedColor;

  // Etapa 8 — a estratégia é escolhida aqui, uma única vez por render, e é
  // ela quem decide COMO renderizar (nenhum if/else de animação abaixo).
  // Estático sempre vence (nunca depende do valor de `animation` salvo).
  const estrategia = modoEstatico
    ? StaticStrategy
    : (getStrategy(animation) ?? getStrategy('fade'));

  const ctxEstrategia = useMemo(() => ({
    widget: atual,
    widgets,
    index,
    speedMs,
    textColor: corTexto,
    mutedColor: corMuted,
    iconColor: iconColorOverride,
    separatorColor: separatorColorOverride,
    elementoRef,
  }), [atual, widgets, index, speedMs, corTexto, corMuted, iconColorOverride, separatorColorOverride]);

  useAnimationStrategyLifecycle(enabled && widgets.length > 0 ? estrategia : null, ctxEstrategia, frozen);

  // Etapa 2 — desligado: nada renderiza (coluna central do Grid colapsa).
  if (!enabled) return null;

  const semMensagemFixa = !fixedMessages || fixedMessages.length === 0;
  const semConteudoRotativo = loading || widgets.length === 0;
  // RB-005 (já garantida pelo SmartHeaderEngine, frozen): sem nenhum widget
  // com conteúdo, não mostra nada — nunca um placeholder vazio ocupando
  // espaço no Header (distinto do placeholder de LAYOUT da Etapa 2, que é a
  // ausência total do componente). Fase 5.2, Etapa 3: uma mensagem "Fixar
  // como destaque" sozinha (sem nenhum outro widget ativo) já é conteúdo
  // suficiente — só devolve `null` quando NEM rotação NEM mensagem fixa têm
  // algo para mostrar.
  if (semConteudoRotativo && semMensagemFixa) return null;

  // Ajuste 2026-07-20 (a pedido do usuário, causa raiz de "ícone Home
  // parece solto"): antes `justify-center` centralizava o conteúdo dentro
  // desta coluna `1fr` (bem larga) do grid do Header — o texto ficava
  // longe do ícone Home (região anterior do grid) independente de
  // qualquer ajuste de margem nessa borda, porque a posição inicial do
  // texto não dependia da largura do conteúdo, e sim do centro da coluna
  // inteira. `justify-start` faz o conteúdo começar colado à borda
  // esquerda desta região — junto com o `marginRight` já aplicado em
  // `HeaderBreadcrumbRegion.jsx`, o ícone passa a ler como o primeiro
  // elemento da sequência.
  //
  // Ajuste 2026-08-02 (pedido do usuário — "quando eu seleciono uma opção
  // que não seja o bloomberg, os widgets aparecem escantiados a esquerda
  // do text ticker, gostaria que fosse centralizado"): o `justify-start`
  // acima resolvia o "ícone Home solto" para QUALQUER conteúdo — mas para
  // as estratégias CONTÍNUAS (Bloomberg/Marquee, `continuo === true`) isso
  // nunca fez diferença visual (o ticker usa `w-full`/`flex-1` e preenche
  // 100% da largura de qualquer forma — ver `SmartHeaderTicker.jsx`). Para
  // as estratégias DISCRETAS (fade/slide/flip/cards/crossfade/estático —
  // um único widget por vez, largura natural do conteúdo), `justify-start`
  // prendia o widget colado à esquerda, bem perto do "Hoje" — exatamente o
  // "escantiado" que o usuário reportou. Correção ESCOPADA: `justify-start`
  // continua exclusivo do modo contínuo (zero regressão do ajuste de
  // 2026-07-20, que era sobre esse caso); nos modos discretos, agora
  // `justify-center` centraliza o grupo (mensagens fixas + widget rotativo)
  // dentro do espaço do Smart Header. Nenhuma outra propriedade
  // (px-4/gap-3/lógica de widgets/animação/rotação) foi tocada.
  // AJUSTE 2026-08-02 (SmartHeaderPanelBody.jsx): quando existe mensagem
  // fixa E conteúdo rotativo ao mesmo tempo, este `justify-content` deixou
  // de ter efeito visível sobre a mensagem fixa — ela ganhou posição
  // própria (nunca mais recentraliza junto com o grupo, ver comentário
  // completo em `SmartHeaderPanelBody.jsx`). Continua valendo exatamente
  // como antes nos 2 casos que já dependiam dele: só conteúdo rotativo
  // (sem mensagem fixa) e só mensagem fixa (sem conteúdo rotativo).
  const alinhamentoConteudo = continuo ? 'justify-start' : 'justify-center';

  return (
    <div
      className={`flex-1 min-w-0 flex items-center ${alinhamentoConteudo} px-4 gap-3 ${wrapperClassName}`}
      style={wrapperStyle}
    >
      <SmartHeaderPanelBody
        fixedMessages={fixedMessages}
        corTexto={corTexto}
        semConteudoRotativo={semConteudoRotativo}
        estrategia={estrategia}
        ctxEstrategia={ctxEstrategia}
      />
    </div>
  );
};

export default SmartHeader;
