import { useEffect, useRef, useState } from 'react';

/**
 * useWizardValidation.js — WizardValidator (Fase 2, ver ADR-011 §Fase 2).
 *
 * Extraído do `WizardLayout` monolítico da Fase 1 — toda a lógica de
 * navegação/validação/submissão que antes vivia dentro do componente vira
 * um hook puro de estado + funções, testável isoladamente (sem precisar
 * montar JSX) e reutilizável por qualquer wizard que não queira a moldura
 * visual do `WizardLayout` (ex.: um wizard embutido numa página, não num
 * modal/tela cheia).
 *
 * ## `submissionMode` — evolução de `allowSubmitAnyStep` (Fase 1)
 *
 * - `'end-only'` (default) — padrão clássico de wizard: "Salvar" só existe
 *   na última etapa. Ao chegar lá, a navegação sequencial já garantiu que
 *   toda etapa anterior teve seu `validate` chamado e aprovado — o submit
 *   final NÃO repete a validação/persistência das etapas anteriores.
 *   Correto para wizards onde `validate` tem efeito colateral (grava no
 *   servidor) — repetir seria duplicar a escrita.
 * - `'any-step'` — "Salvar" fica disponível em qualquer etapa. Ao ser
 *   acionado, roda `validate` de TODAS as etapas que declaram uma (mesmo
 *   as não visitadas), pulando para a primeira que falhar. Assume que
 *   `validate` é idempotente/sem efeito colateral perigoso (pode ser
 *   chamado fora de ordem e mais de uma vez) — uso típico: wizard onde só
 *   a 1ª etapa tem campo obrigatório e o resto é opcional (ex.: Lead).
 *
 * ## `validate` pode ser assíncrono
 *
 * `steps[i].validate` pode retornar `boolean`, `string` (mensagem de erro)
 * ou uma `Promise` desses mesmos valores — necessário para wizards que
 * persistem cada etapa no servidor antes de avançar (ex.: VisitaTecnicaWizard,
 * que grava `visitas_tecnicas`/`estudos_comerciais` a cada "Salvar e
 * continuar"). Enquanto a Promise está pendente, `navegando` fica `true`
 * (o chamador deve desabilitar os botões de navegação nesse intervalo).
 *
 * @param {Object} params
 * @param {Array<{key:string,label:string,validate?:Function}>} params.steps
 * @param {number} params.activeStep
 * @param {Function} params.onStepChange
 * @param {Function} [params.onValidationError]
 * @param {Function} params.onSubmit
 * @param {'end-only'|'any-step'} [params.submissionMode='end-only']
 * @param {boolean} params.isOpen — reseta `maxVisited` quando o wizard reabre.
 */
export const SUBMISSION_MODES = { END_ONLY: 'end-only', ANY_STEP: 'any-step' };

export function useWizardValidation({
  steps = [],
  activeStep = 0,
  onStepChange,
  onValidationError,
  onSubmit,
  submissionMode = SUBMISSION_MODES.END_ONLY,
  isOpen,
}) {
  const [maxVisited, setMaxVisited] = useState(activeStep);
  const [navegando, setNavegando] = useState(false);

  useEffect(() => {
    if (isOpen) setMaxVisited(activeStep);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    setMaxVisited((m) => Math.max(m, activeStep));
  }, [activeStep]);

  // BUG (2026-07-15): `maxVisited` só era resetado quando `isOpen` mudava de
  // valor. Isso funciona para wizards em modal (fecham/reabrem, `isOpen`
  // alterna). Mas em wizards fullscreen multi-fase (ex.: VisitaTecnicaWizard,
  // que troca de "Visita Técnica" para "Avaliação Técnica" sem desmontar o
  // WizardLayout), `isOpen` é uma prop fixa (`true`) — nunca muda — então o
  // `maxVisited` da fase anterior (ex.: 9, após percorrer as 10 etapas da
  // Visita) "vazava" para a fase seguinte, destravando de propósito todos os
  // pills da nova fase mesmo na sua 1ª etapa. Resultado observado: a fase 1
  // trava corretamente os passos ainda não visitados, mas a fase 2 aparece
  // com todos os passos já clicáveis desde o início — inconsistente.
  //
  // Correção: detectar quando o CONJUNTO de etapas muda (assinatura pelas
  // `key`s, já que o array `steps` é recriado a cada render mesmo dentro da
  // mesma fase) e resetar `maxVisited` nesse caso — igual ao que já acontece
  // num reabrir de modal. Preserva 100% do comportamento para wizards de
  // fase única (a assinatura nunca muda, este efeito nunca dispara).
  const stepsKey = steps.map((s) => s.key).join('|');
  const prevStepsKeyRef = useRef(stepsKey);
  useEffect(() => {
    const trocouConjuntoDeEtapas = prevStepsKeyRef.current !== stepsKey;
    prevStepsKeyRef.current = stepsKey;
    if (isOpen && trocouConjuntoDeEtapas) setMaxVisited(activeStep);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepsKey]);

  const total = steps.length;
  const isLast = activeStep === total - 1;
  const progresso = total ? Math.round(((activeStep + 1) / total) * 100) : 100;
  const stepAtual = steps[activeStep];

  const irPara = (indice) => {
    if (indice < 0 || indice >= total) return;
    if (indice > maxVisited) return; // nunca pula adiante — usado pelos "pills" de navegação (clique direto)
    onStepChange?.(indice);
  };

  // BUG (2026-07-14): avançar() chamava irPara(activeStep + 1) para seguir
  // para a próxima etapa após validação bem-sucedida. Mas irPara() bloqueia
  // qualquer índice > maxVisited — e maxVisited só cresce reagindo a uma
  // mudança de `activeStep` (prop), que por sua vez só muda depois que
  // onStepChange já foi chamado com sucesso. Resultado: um deadlock —
  // irPara(1) recusa avançar porque maxVisited ainda é 0; como a navegação
  // é recusada, onStepChange nunca dispara; como onStepChange nunca dispara,
  // maxVisited nunca sobe. O botão "Próximo" ficava permanentemente sem
  // efeito (nenhuma navegação, nenhum erro, nenhum feedback) sempre que a
  // etapa era válida — e os "pills" de navegação (WizardNavigation) ficavam
  // travados na 1ª etapa pelo mesmo motivo, já que dependem do mesmo
  // `maxVisited`.
  //
  // Correção: o avanço sequencial pós-validação é sempre legítimo (acabou de
  // passar em `validate()`) — não deve passar pela mesma trava de "nunca
  // pular adiante" que existe para impedir o usuário de clicar direto num
  // pill de uma etapa ainda não validada. `avancarPara` atualiza
  // `maxVisited` e chama `onStepChange` diretamente, sem a checagem de
  // `irPara`. `irPara` continua exatamente como antes para uso exclusivo dos
  // pills de navegação (clique direto do usuário).
  const avancarPara = (indice) => {
    setMaxVisited((m) => Math.max(m, indice));
    onStepChange?.(indice);
  };

  const rodarValidate = async (indice) => {
    const s = steps[indice];
    if (!s?.validate) return true;
    try {
      return await s.validate();
    } catch (err) {
      // Um `validate` assíncrono que falha (ex.: erro de rede ao persistir
      // a etapa) nunca deve travar o Wizard silenciosamente — vira bloqueio
      // com mensagem, igual a um `validate` que retornou `string`.
      return err?.message || 'Erro ao processar esta etapa. Tente novamente.';
    }
  };

  const bloquear = (indice, resultado) => {
    setMaxVisited((m) => Math.max(m, indice));
    onStepChange?.(indice);
    onValidationError?.(typeof resultado === 'string' ? resultado : 'Corrija os campos obrigatórios desta etapa.');
  };

  // Submit final. Ver regra de `submissionMode` no cabeçalho do arquivo.
  const finalizarEnvio = async () => {
    if (submissionMode === SUBMISSION_MODES.ANY_STEP) {
      for (let i = 0; i < steps.length; i++) {
        if (!steps[i]?.validate) continue;
        const resultado = await rodarValidate(i);
        if (resultado === false || typeof resultado === 'string') {
          bloquear(i, resultado);
          return;
        }
      }
    }
    // 'end-only': a etapa atual (última) já foi validada por `avancar()`
    // logo antes de chamar esta função — nada mais a repetir.
    onSubmit?.();
  };

  const avancar = async () => {
    setNavegando(true);
    try {
      const resultado = await rodarValidate(activeStep);
      if (resultado === false || typeof resultado === 'string') {
        onValidationError?.(typeof resultado === 'string' ? resultado : 'Corrija os campos obrigatórios desta etapa.');
        return;
      }
      if (isLast) {
        await finalizarEnvio();
        return;
      }
      avancarPara(activeStep + 1); // validação já passou — avanço sempre permitido (ver comentário do bug acima)
    } finally {
      setNavegando(false);
    }
  };

  const salvarAgora = async () => {
    setNavegando(true);
    try {
      await finalizarEnvio();
    } finally {
      setNavegando(false);
    }
  };

  const voltar = () => {
    if (activeStep > 0) irPara(activeStep - 1);
  };

  return { maxVisited, navegando, isLast, progresso, total, stepAtual, irPara, avancar, voltar, salvarAgora };
}
