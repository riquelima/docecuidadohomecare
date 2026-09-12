/**
 * components/forms/index.js — barrel dos Formulários Reutilizáveis.
 *
 * Ver convenção completa em `docs/design-system/anexos/REUSABLE_FORMS.md`. Resumo:
 * todo form aqui é "container-agnóstico" — nunca renderiza `BaseModal` ou
 * `WizardLayout` próprios, expõe `submit()` via ref, e delega 100% da
 * regra de negócio a hooks/services já existentes.
 */
export { default as EscalaPadraoForm } from './EscalaPadraoForm';
export { default as PlanoForm } from './PlanoForm';
