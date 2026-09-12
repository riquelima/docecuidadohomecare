import React, { useRef, useEffect } from 'react';
import BaseModal from '@/components/BaseModal';
import WizardHeader from './WizardHeader';
import WizardProgress from './WizardProgress';
import WizardNavigation from './WizardNavigation';
import WizardFooter from './WizardFooter';
import { useWizardValidation, SUBMISSION_MODES } from './useWizardValidation';
import { useFocusModeLock } from '@/design-system/overlay/useFocusModeLock.js';

/**
 * WizardLayout.jsx — ADR-011 (WizardLayout como padrão oficial de fluxos
 * multi-etapa). Fase 2: componente que era um único arquivo grande virou o
 * orquestrador de peças menores e independentes (`components/wizard/*`),
 * cada uma reutilizável fora do Wizard também se algum dia fizer sentido
 * (ex.: `WizardSidebar` num painel de detalhe que não é wizard).
 *
 * Duas variantes de contêiner, mesma lógica de passos:
 *   variant="modal"       — construído sobre `BaseModal` + `fixedHeight`.
 *   variant="fullscreen"  — equivalente ao padrão original do VisitaTecnicaWizard.
 *
 * Não substitui nenhum primitivo de Modal existente (Design System
 * congelado) — compõe `BaseModal` + peças já oficiais.
 *
 * @param {'modal'|'fullscreen'} [variant='modal']
 * @param {boolean} isOpen — em `variant="modal"` controla o `open` do Radix
 *   Dialog (via `BaseModal`) — obrigatório para animação/foco/Escape
 *   funcionarem. Em `variant="fullscreen"` é mais simples (só decide
 *   `return null`, ver ADR-011 Fase 3 — auditoria confirmou que hoje nenhum
 *   consumidor alterna `isOpen` num `WizardLayout fullscreen` já montado; o
 *   `VisitaTecnicaWizard` monta/desmonta uma instância nova por fase) — mas
 *   a prop continua obrigatória nas duas variantes por uniformidade de API.
 * @param {Function} onClose
 * @param {string} title
 * @param {string} [description]
 * @param {Array<{key:string,label:string,icon?:React.ComponentType,validate?:Function}>} steps
 *   `validate` pode ser síncrono OU assíncrono (Promise) — ver
 *   `useWizardValidation.js`. Retorno: `true`/`undefined` (ok), `false`
 *   (bloqueia, mensagem genérica) ou `string` (bloqueia, mensagem específica).
 * @param {number} activeStep
 * @param {Function} onStepChange
 * @param {Function} [onValidationError] — `(message) => void`.
 * @param {Function} onSubmit
 * @param {boolean} [loading=false] — loading externo (ex.: submit em andamento no chamador).
 * @param {'sm'|'md'|'lg'|'xl'|'2xl'} [size='xl']
 * @param {boolean} [fixedHeight=true]
 * @param {string} [submitLabel='Salvar']
 * @param {string} [nextLabel='Próximo']
 * @param {string} [backLabel='Voltar']
 * @param {string} [cancelLabel='Cancelar']
 * @param {'end-only'|'any-step'} [submissionMode='end-only'] — ver
 *   `useWizardValidation.js` para a semântica completa de cada modo.
 * @param {boolean} [allowSubmitAnyStep] — **depreciado**, use `submissionMode="any-step"`.
 *   Mantido por compatibilidade (Fase 1) — mapeado internamente.
 * @param {React.ReactNode} [sidebar] — `WizardSidebar` (ou qualquer nó),
 *   renderizado como coluna lateral fixa (`hidden lg:flex` — só desktop).
 * @param {React.ReactNode} [badge] — indicador extra no header (ex.: fase
 *   atual em wizards com múltiplas fases, como o VisitaTecnicaWizard).
 * @param {React.ReactNode} children — conteúdo da etapa ATIVA.
 */
const WizardLayout = ({
  variant = 'modal',
  isOpen,
  onClose,
  title,
  description,
  steps = [],
  activeStep = 0,
  onStepChange,
  onValidationError,
  onSubmit,
  loading = false,
  size = 'xl',
  fixedHeight = true,
  submitLabel = 'Salvar',
  nextLabel = 'Próximo',
  backLabel = 'Voltar',
  cancelLabel = 'Cancelar',
  submissionMode,
  allowSubmitAnyStep,
  sidebar,
  badge,
  children,
}) => {
  const modoResolvido = submissionMode
    || (allowSubmitAnyStep ? SUBMISSION_MODES.ANY_STEP : SUBMISSION_MODES.END_ONLY);

  if (allowSubmitAnyStep && !submissionMode && process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.warn('[WizardLayout] prop "allowSubmitAnyStep" está depreciada — use submissionMode="any-step".');
  }

  const { maxVisited, navegando, isLast, progresso, total, stepAtual, irPara, avancar, voltar, salvarAgora } =
    useWizardValidation({ steps, activeStep, onStepChange, onValidationError, onSubmit, submissionMode: modoResolvido, isOpen });

  // BUGFIX (2026-08-17) — "mancha"/resíduo do chrome institucional visível
  // sobre o header do wizard fullscreen (achado do usuário em
  // VisitaTecnicaWizard, mas sistêmico: qualquer `WizardLayout
  // variant="fullscreen"` era afetado, por nascer dentro de `<main>` do
  // AppShell). Causa raiz: o plano/filete/arco/linha do chrome institucional
  // (`AppShell.jsx`, "não é opcional") continuavam sendo desenhados por trás
  // do overlay — mesmo com `fixed inset-0 z-50` e fundo opaco, uma parte do
  // chrome permanecia visível (bug de composição, não investigável a fundo
  // sem o motor real do Chromium; confirmado ao vivo que só desligar o
  // chrome resolve — z-index/isolation/transform no próprio wizard não
  // resolvem). `AppShell` já tem o mecanismo exato para isso —
  // `focusMode` — usado hoje por `EscalaPage.jsx` (evento `dc_focus_mode`)
  // para o mesmo propósito (tela cheia sem chrome). Reaproveitado aqui, no
  // ÚNICO lugar que constrói o container fullscreen, em vez de cada
  // consumidor do WizardLayout ter que lembrar de fazer isso sozinho.
  //
  // BUGFIX (2026-08-17, 2ª rodada) — trocado o `dispatchEvent` cru por
  // `useFocusModeLock` (contador, ver `useFocusModeLock.js`). Motivo: o
  // `VisitaTecnicaWizard` desmonta ESTE `WizardLayout` a cada troca de fase
  // (ex.: avaliação→resumo), e o `false` do cleanup daqui corria por cima do
  // `true` que a fase seguinte (fora do WizardLayout) já deveria ter
  // ligado — a "mancha" reaparecia logo após salvar a avaliação.
  useFocusModeLock(variant === 'fullscreen' && isOpen);

  const desabilitado = loading || navegando;
  const mostrarProximo = !isLast;
  const mostrarSalvar = isLast || modoResolvido === SUBMISSION_MODES.ANY_STEP;

  const Progresso = <WizardProgress activeStep={activeStep} total={total} label={stepAtual?.label} progresso={progresso} />;
  const Navegacao = <WizardNavigation steps={steps} activeStep={activeStep} maxVisited={maxVisited} onStepClick={irPara} />;
  const Rodape = (
    <WizardFooter
      variant={variant}
      onCancel={onClose}
      onBack={voltar}
      onNext={avancar}
      onSubmit={salvarAgora}
      backDisabled={activeStep === 0}
      showNext={mostrarProximo}
      showSubmit={mostrarSalvar}
      nextVariant={modoResolvido === SUBMISSION_MODES.ANY_STEP ? 'outline' : 'primary'}
      busy={desabilitado}
      nextLabel={nextLabel}
      submitLabel={submitLabel}
      cancelLabel={cancelLabel}
      backLabel={backLabel}
    />
  );

  // Enter avança (exceto em <textarea>, para não interceptar quebra de
  // linha do usuário); setas ←/→ (com Alt/Cmd) navegam entre etapas já
  // visitadas.
  const handleKeyDown = (e) => {
    const emTextarea = e.target?.tagName === 'TEXTAREA';
    if (e.key === 'Enter' && !emTextarea && !e.shiftKey) {
      e.preventDefault();
      avancar();
    } else if (e.key === 'ArrowRight' && (e.metaKey || e.altKey)) {
      e.preventDefault();
      irPara(activeStep + 1);
    } else if (e.key === 'ArrowLeft' && (e.metaKey || e.altKey)) {
      e.preventDefault();
      irPara(activeStep - 1);
    }
  };

  // Item 3 (Homologação Jornada Comercial, 2026-07-21): "Próximo"/"Voltar"/
  // "Abrir etapa" (WizardNavigation → irPara) trocam `activeStep` mas o
  // conteúdo de uma etapa mais curta podia nascer no meio do scroll deixado
  // pela etapa anterior, mais longa. Comportamento ÚNICO e compartilhado
  // (nunca por wizard/campo): variante fullscreen reseta seu próprio
  // container de scroll aqui; variante "modal" delega ao MESMO mecanismo já
  // usado por qualquer BaseModal (`scrollResetKey`, ver BaseModal.jsx).
  const scrollFullscreenRef = useRef(null);
  useEffect(() => {
    if (scrollFullscreenRef.current) scrollFullscreenRef.current.scrollTop = 0;
  }, [activeStep]);

  if (variant === 'fullscreen') {
    if (!isOpen) return null;
    // Largura compartilhada por Header/Steps/Conteúdo/Rodapé — mantém tudo
    // alinhado na mesma coluna, com ou sem `sidebar`.
    const largura = sidebar ? 'max-w-5xl' : 'max-w-3xl';
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col" onKeyDown={handleKeyDown}>
        <WizardHeader title={title} description={description} badge={badge} onClose={onClose} cancelLabel={cancelLabel} />

        {/* Progresso + navegação — fixos, nunca rolam (mesmo contrato do
            BaseModal: header/steps/footer fixos, scroll só na área de
            conteúdo abaixo). Elimina o "pulo" de posição do rodapé
            Voltar/Salvar entre etapas com quantidades de campo diferentes. */}
        <div className={`shrink-0 ${largura} mx-auto w-full px-4 sm:px-8 pt-6 space-y-3`}>
          {Progresso}
          {Navegacao}
        </div>

        {/* Único ponto de scroll do wizard inteiro. */}
        <div ref={scrollFullscreenRef} className="flex-1 min-h-0 overflow-y-auto">
          <div className={`${largura} mx-auto px-4 sm:px-8 py-4 ${sidebar ? 'flex gap-6' : ''}`}>
            <div className="flex-1 min-w-0">{children}</div>
            {sidebar}
          </div>
        </div>

        {/* Rodapé — fixo, sempre na mesma posição na tela. */}
        <div className="shrink-0 border-t bg-background px-4 sm:px-8 py-3">
          <div className={`${largura} mx-auto`}>{Rodape}</div>
        </div>
      </div>
    );
  }

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title={title} description={description} size={size} fixedHeight={fixedHeight} footer={Rodape} scrollResetKey={activeStep}>
      <div className="flex gap-4 h-full min-h-0">
        <div className="flex-1 min-w-0 space-y-4 h-full flex flex-col" onKeyDown={handleKeyDown}>
          {Progresso}
          {Navegacao}
          <div className="flex-1 min-h-0">{children}</div>
        </div>
        {sidebar}
      </div>
    </BaseModal>
  );
};

export default WizardLayout;
export { readWizardDraft, saveWizardDraft, clearWizardDraft, useWizardAutosave } from './useWizardAutosave';
export { localStorageAdapter, sessionStorageAdapter, createMemoryStorageAdapter } from './storageAdapters';
export { SUBMISSION_MODES } from './useWizardValidation';
export { default as WizardSidebar } from './WizardSidebar';
export { default as WizardHeader } from './WizardHeader';
export { default as WizardProgress } from './WizardProgress';
export { default as WizardNavigation } from './WizardNavigation';
export { default as WizardFooter } from './WizardFooter';
export { useWizardValidation } from './useWizardValidation';
