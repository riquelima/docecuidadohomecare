/**
 * store.js — Launcher desacoplado dos Wizards do Paciente.
 *
 * Mesmo padrão do `toast()` da sonner: uma função de módulo, chamável de
 * QUALQUER lugar (componente React, hook, `workflowExecutor.js`, uma futura
 * integração ISA) sem precisar de Context/Provider por chamador — só um
 * único host (`PacienteWizardsHost`) precisa estar montado uma vez, na raiz
 * do app, escutando este singleton.
 *
 * Por que não usar React Context aqui: Context exige que o chamador esteja
 * dentro da árvore do Provider e seja um componente/hook. O objetivo
 * explícito desta extração (ver `docs/architecture/JORNADA_PACIENTE.md`,
 * ajuste pós-Fase A) é permitir que código não-React (Workflow Engine,
 * futura ISA) também possa abrir o wizard — por isso um singleton simples,
 * sem dependência de árvore de componentes.
 */

let listener = null;

/**
 * Chamado pelo `PacienteWizardsHost` (uma única vez, na raiz do app) para
 * se registrar como o receptor das solicitações de abertura.
 * @param {Function} fn — `(tipo, payload) => void`
 * @returns {Function} unsubscribe
 */
export function _subscribe(fn) {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}

function _emitir(tipo, payload) {
  if (!listener) {
    // eslint-disable-next-line no-console
    console.warn(
      `[pacienteWizards] Nenhum <PacienteWizardsHost/> montado — a solicitação "${tipo}" foi ignorada. ` +
      'Monte <PacienteWizardsHost/> uma vez na raiz do app (ver App.jsx).'
    );
    return;
  }
  listener(tipo, payload);
}

/**
 * Abre o Wizard de Configuração Operacional para um paciente.
 * Chamável de qualquer lugar: Tela 360°, Dashboard, um handler do
 * `workflowExecutor.js`, ou futuramente a ISA.
 * @param {object} paciente
 * @param {object} [opcoes]
 * @param {Function} [opcoes.onSuccess]
 */
export function abrirConfiguracaoOperacional(paciente, opcoes = {}) {
  _emitir('configuracao-operacional', { paciente, ...opcoes });
}
