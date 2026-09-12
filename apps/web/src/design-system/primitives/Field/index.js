/** Campos — família 2 da Component Library. Ver `Field.docs.md`. */
export { Field, useFieldContext } from './Field.jsx';
export { Input, resolverEstado } from './Input.jsx';
export { Textarea } from './Textarea.jsx';
export {
  criarPreset,
  PasswordInput,
  SearchInput,
  NumberInput,
  EmailInput,
  UrlInput,
  TelInput,
  PRESETS_PENDENTES,
} from './presets.jsx';
/**
 * CurrencyInput — Fase Data Entry Avançado (construção) · ADR-DS-009.
 * Primeira máscara do Cap. 4 implementada; não é `criarPreset()` (ver
 * comentário no próprio arquivo).
 */
export { CurrencyInput } from './CurrencyInput.jsx';
export {
  MASCARAS_PREVISTAS,
  registrarMascara,
  temMascara,
  mascarasRegistradas,
  aplicarMascara,
  alinhamentoDe,
} from './masks.js';
