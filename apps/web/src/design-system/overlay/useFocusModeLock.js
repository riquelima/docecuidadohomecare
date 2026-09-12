/**
 * useFocusModeLock.js — Contador de travas do "modo foco" (`dc_focus_mode`)
 * ============================================================================
 * BUGFIX (2026-08-17) — "mancha" do chrome institucional (plano/filete/arco/
 * linha de `AppShell.jsx`) visível sobre wizards fullscreen (achado do
 * usuário em Visita Técnica). Causa raiz do bug original: `AppShell` só
 * esconde o chrome quando recebe `focusMode=true` via evento
 * `window.dc_focus_mode` (mecanismo já usado por `EscalaPage.jsx`), e os
 * wizards fullscreen (`WizardLayout`, `VisitaTecnicaWizard`,
 * `WizardConfiguracaoOperacional`, `ContratoDocumentoEditorModal`) nunca
 * disparavam esse evento.
 *
 * Causa raiz do SEGUNDO bug, achado ao corrigir o primeiro: `VisitaTecnicaWizard`
 * tem 3 fases ('visita'/'avaliacao' via `WizardLayout`, 'resumo' fora dele) —
 * o componente inteiro fica montado a troca inteira, mas o `WizardLayout`
 * interno desmonta/remonta a cada troca de fase. Se cada um despachasse
 * `true`/`false` direto (booleano cru, sem contagem), a troca de fase
 * desliga o modo foco no meio do caminho: o `WizardLayout` da fase antiga
 * desmonta e despacha `false` DEPOIS que a fase nova (fora do
 * `WizardLayout`) já deveria estar com o modo foco ligado — a "mancha"
 * reaparecia exatamente "depois que salva a avaliação" (troca
 * avaliação→resumo).
 *
 * Solução: mesmo padrão de `useScrollLock.js` (contador em vez de booleano)
 * — só o último a soltar realmente desliga. Suporta com segurança qualquer
 * combinação de camadas fullscreen aninhadas/concorrentes, atuais ou
 * futuras, sem cada consumidor ter que coordenar manualmente com os outros.
 */
import { useEffect } from 'react';

let travas = 0;

function ligar() {
  travas += 1;
  if (travas === 1) {
    window.dispatchEvent(new CustomEvent('dc_focus_mode', { detail: true }));
  }
}

function desligar() {
  travas = Math.max(0, travas - 1);
  if (travas === 0) {
    window.dispatchEvent(new CustomEvent('dc_focus_mode', { detail: false }));
  }
}

/**
 * @param {boolean} ativo — enquanto `true`, mantém uma trava deste consumidor.
 */
export function useFocusModeLock(ativo) {
  useEffect(() => {
    if (!ativo) return undefined;
    ligar();
    return desligar;
  }, [ativo]);
}

/** Quantidade de travas ativas. Só para teste. */
export const _travasFocusModeAtivas = () => travas;
