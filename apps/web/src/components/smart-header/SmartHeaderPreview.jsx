/**
 * components/smart-header/SmartHeaderPreview.jsx
 *
 * Fase 5.2, Etapa 2 ("Preview em tempo real") — pedido explícito do
 * usuário: "o preview deve reproduzir exatamente o Smart Header... usar os
 * próprios componentes, não imagens".
 *
 * Reaproveita o pipeline REAL, componente a componente:
 *   `PriorityEngine.aplicarRegrasDePrioridade` (ordena/suprime, RB real) →
 *   `CustomMessageWidget.resolverMensagensPersonalizadas` (Etapa 3, real) →
 *   `useSmartHeaderRotation`/`RotationEngine` (rotação real, com timer real) →
 *   `PersonalizationRegistry.resolverEstiloPainel` (cores/tema, real) →
 *   `animationStrategies.getStrategy`/`StaticStrategy` (Strategy Pattern
 *   real, Fase 5.1) → `SmartHeaderPanelBody` (MESMO componente que
 *   `SmartHeader.jsx` usa dentro do Header de verdade).
 *
 * A ÚNICA coisa que não é real aqui são os DADOS dos widgets: em vez de
 * `useSmartHeaderData` (que buscaria coberturas/financeiro/alertas reais
 * via Providers — IO assíncrono, fora de propósito para um preview dentro
 * de um modal de configuração), usa `AMOSTRA_WIDGETS`, texto de exemplo
 * fixo por id — os MESMOS ids do `WIDGET_REGISTRY` (nenhuma lista
 * duplicada), então "Selecionar todos"/toggle de um widget no formulário
 * reflete corretamente no preview.
 *
 * HOTFIX FINAL DE CONSOLIDAÇÃO — HOTFIX 1/6 (2026-07-20): "Mensagens
 * personalizadas" (`CUSTOM_MESSAGES_TOGGLE_ID`) é um toggle PRÓPRIO,
 * independente de "Frase institucional" (`frases`) — mesma leitura usada
 * em `SmartHeaderEngine.js`, reaproveitada aqui em vez de duplicada.
 * Necessário para o Preview continuar reproduzindo EXATAMENTE o Smart
 * Header real (Hotfix 6, "não pode existir renderização diferente"): sem
 * este espelhamento, desmarcar "Mensagens personalizadas" continuaria
 * mostrando as mensagens no Preview enquanto o Header real já as
 * esconderia — a mesma divergência que este hotfix inteiro existe para
 * eliminar. O ícone/cor de cada mensagem (Hotfix 2/3/5/8) também chegam
 * aqui automaticamente, sem nenhum código novo: `resolverMensagensPersonalizadas`
 * (não alterado neste arquivo) já devolve `widget.icon` resolvido pelo
 * IconRegistry, e `SmartHeaderPanelBody`/`SmartHeaderContent.jsx`/
 * `SmartHeaderTicker.jsx` (os MESMOS componentes usados pelo Header real,
 * reaproveitados aqui) já aplicam a paleta semântica — o Preview nunca
 * teve (nem precisa ter) sua própria cópia dessa lógica.
 */
import React, { useMemo } from 'react';
import { WIDGET_REGISTRY, CUSTOM_MESSAGES_TOGGLE_ID } from '@/lib/smartHeader/WidgetRegistry';
import { aplicarRegrasDePrioridade } from '@/lib/smartHeader/PriorityEngine';
import { resolverVelocidadeMs } from '@/lib/smartHeader/RotationEngine';
import { resolverMensagensPersonalizadas } from '@/lib/smartHeader/widgets/CustomMessageWidget';
import { resolverEstiloPainel } from '@/lib/smartHeader/PersonalizationRegistry';
import { getStrategy, StaticStrategy } from '@/lib/smartHeader/animationStrategies';
import { useSmartHeaderRotation } from '@/components/header/SmartHeaderRotation';
import SmartHeaderPanelBody from '@/components/header/SmartHeaderPanelBody';
import PreviewViewport from '@/components/smart-header/PreviewViewport';

// Texto de exemplo por id de widget — mesmos ids do WidgetRegistry, mesmo
// shape que SmartHeaderEngine produziria (priorityGroup/icon/tone reais,
// vindos da própria definição — só `texto` é inventado, para o preview
// nunca depender de dado real da empresa).
const AMOSTRA_TEXTO = Object.freeze({
  alertas:      '2 alertas críticos precisam de atenção',
  coberturas:   '3 pacientes sem cobertura hoje',
  escalas:      '1 escala incompleta',
  recebimentos: 'R$ 4.500,00 recebidos hoje',
  pagamentos:   'R$ 1.200,00 pagos hoje',
  frases:       'Cuidar é transformar vidas.',
  aniversarios: 'Hoje é aniversário de Ana e mais 1 pessoa.',
});

function montarWidgetsAmostra(togglesUsuario) {
  return WIDGET_REGISTRY
    .filter((def) => (togglesUsuario?.[def.id] ?? true) !== false)
    .map((def) => ({ ...def, texto: AMOSTRA_TEXTO[def.id] }));
}

/**
 * @param {object} form — o MESMO objeto de estado do formulário de
 *   `SmartHeaderSettingsModal.jsx` (achatado — widgets/mode/speed/animation/
 *   theme/background/textColor/border/shadow/iconColorMode/.../customMessages).
 */
const SmartHeaderPreview = ({ form }) => {
  const modoEstatico = form.mode === 'estatico';

  const { widgets, fixedMessages, temAlertaCritico } = useMemo(() => {
    const amostra = montarWidgetsAmostra(form.widgets);
    const habilitadoMensagensPersonalizadas = (form.widgets?.[CUSTOM_MESSAGES_TOGGLE_ID] ?? true) !== false;
    const { rotativas, fixas } = habilitadoMensagensPersonalizadas
      ? resolverMensagensPersonalizadas(form.customMessages)
      : { rotativas: [], fixas: [] };
    const { widgets: ordenados, temAlertaCritico: critico } = aplicarRegrasDePrioridade([...amostra, ...rotativas]);
    return { widgets: ordenados, fixedMessages: critico ? [] : fixas, temAlertaCritico: critico };
  }, [form.widgets, form.customMessages]);

  const speedMs = resolverVelocidadeMs(form.speed);
  const { atual, index } = useSmartHeaderRotation(
    widgets,
    { mode: modoEstatico ? 'estatico' : form.mode, speedMs, alertasInterrompemRotacao: form.alertasInterrompemRotacao },
    {},
  );

  const { wrapperClassName, wrapperStyle, textColorOverride, iconColorOverride, separatorColorOverride } = useMemo(
    () => resolverEstiloPainel(form, { sistemaEhEscuro: false }),
    [form],
  );

  const corTexto = textColorOverride ?? '#0F172A';
  const elementoRef = React.useRef(null);

  const estrategia = modoEstatico ? StaticStrategy : (getStrategy(form.animation) ?? getStrategy('fade'));
  const ctxEstrategia = useMemo(() => ({
    widget: atual,
    widgets,
    index,
    speedMs,
    textColor: corTexto,
    mutedColor: '#64748B',
    iconColor: iconColorOverride,
    separatorColor: separatorColorOverride,
    elementoRef,
  }), [atual, widgets, index, speedMs, corTexto, iconColorOverride, separatorColorOverride]);

  const semConteudoRotativo = widgets.length === 0;
  const semNada = semConteudoRotativo && fixedMessages.length === 0;

  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Preview</p>
      {/* Fase 5.3, Etapa 5 — `PreviewViewport` (altura/largura fixas,
          overflow:hidden, position:relative) garante por construção que
          NADA renderizado dentro (Bloomberg incluído, Etapa 6) pode
          alterar o tamanho do modal — ver o cabeçalho de
          `PreviewViewport.jsx` para a explicação completa da causa raiz
          corrigida. `height={56}` casa com a altura da barra do Header
          real (`h-14`, Fase 5.3 Etapa 2 / mantida na Fase 5.4) — o Preview
          usa a MESMA métrica do Header de verdade, não um valor arbitrário. */}
      <PreviewViewport
        height={56}
        aria-label="Pré-visualização do Smart Header com as configurações atuais"
      >
        {!form.enabled && (
          <p className="text-xs text-muted-foreground italic">Smart Header desligado — nada aparece no Header.</p>
        )}
        {form.enabled && semNada && (
          <p className="text-xs text-muted-foreground italic">Nenhum widget ativo para mostrar.</p>
        )}
        {form.enabled && !semNada && (
          <div className={`flex items-center justify-center gap-3 max-w-full min-w-0 overflow-hidden ${wrapperClassName}`} style={wrapperStyle}>
            <SmartHeaderPanelBody
              fixedMessages={fixedMessages}
              corTexto={corTexto}
              semConteudoRotativo={semConteudoRotativo}
              estrategia={estrategia}
              ctxEstrategia={ctxEstrategia}
            />
          </div>
        )}
      </PreviewViewport>
      {temAlertaCritico && (
        <p className="text-[11px] text-muted-foreground/70 mt-1">
          Exemplo com um alerta crítico simulado — por isso frases institucionais/mensagens fixas não aparecem agora (mesma regra do Smart Header real).
        </p>
      )}
    </div>
  );
};

export default SmartHeaderPreview;
