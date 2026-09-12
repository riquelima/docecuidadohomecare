/**
 * presets.jsx — Tipos de domínio da família Campos
 * ============================================================================
 * DS v1.0.0 · Cap. 4: "Os tipos de domínio são composições de `Input` com
 * máscara e validação — não implementações separadas. `Input` recebe `mask` e
 * `validate`; os demais são presets tipados."
 *
 * `criarPreset()` é a fábrica que garante isso: um preset é só um conjunto de
 * props fixas sobre o `Input`. Quando as máscaras chegarem, `DateInput`,
 * `TimeInput`, `CurrencyInput`, `CpfInput`, `CnpjInput`, `PhoneInput` e
 * `CepInput` nascem de uma linha cada — sem componente novo, sem regra
 * espalhada.
 *
 * A Fase 2 entrega os presets que NÃO dependem de máscara. Os que dependem
 * ficam listados em `PRESETS_PENDENTES`, para que a ausência seja explícita
 * no código e não uma lacuna silenciosa.
 */
import { forwardRef } from 'react';
import { Input } from './Input.jsx';

/**
 * Cria um preset tipado de `Input`.
 * @param {string} nome Nome do componente, para o React DevTools.
 * @param {object} padroes Props fixas do preset.
 */
export function criarPreset(nome, padroes) {
  const Preset = forwardRef(function Preset(props, ref) {
    return <Input {...padroes} {...props} ref={ref} />;
  });
  Preset.displayName = nome;
  return Preset;
}

/** Senha. Sem revelar/ocultar: alternância de visibilidade não está no Cap. 4. */
export const PasswordInput = criarPreset('PasswordInput', {
  type: 'password',
  autoComplete: 'current-password',
});

/** Busca. `type="search"` dá a semântica e o botão de limpar nativo. */
export const SearchInput = criarPreset('SearchInput', {
  type: 'search',
  autoComplete: 'off',
  placeholder: 'Buscar',
});

/**
 * Número. Alinhado à direita e em mono tabular — valor comparável linha a
 * linha é mono tabular (Fundação, Cap. 2.4).
 */
export const NumberInput = criarPreset('NumberInput', {
  type: 'number',
  align: 'right',
  numeric: true,
  inputMode: 'numeric',
});

export const EmailInput = criarPreset('EmailInput', {
  type: 'email',
  autoComplete: 'email',
  inputMode: 'email',
});

export const UrlInput = criarPreset('UrlInput', {
  type: 'url',
  inputMode: 'url',
});

/**
 * Telefone SEM máscara. O `PhoneInput` do Cap. 4 é este preset com
 * `mask="phone"` — que a Fase 2 não implementa. Entregar o campo com a
 * semântica correta agora e a máscara depois é aditivo; o contrário exigiria
 * trocar o componente nas telas.
 */
export const TelInput = criarPreset('TelInput', {
  type: 'tel',
  autoComplete: 'tel',
  inputMode: 'tel',
});

/**
 * Presets do Cap. 4 que dependem de máscara e, por isso, ainda NÃO foram
 * entregues. Listados para que a pendência seja verificável por teste em vez
 * de virar esquecimento.
 *
 * `CurrencyInput` SAIU desta lista na Fase Data Entry Avançado — mas não
 * nasceu como uma linha de `criarPreset()` como os demais: precisou de um
 * componente próprio (`CurrencyInput.jsx`) porque a máscara de moeda não
 * formata a cada tecla (ver ADR-DS-009). O resto desta lista continua
 * seguindo o caminho padrão de `criarPreset({ mask })` quando chegar a vez.
 */
export const PRESETS_PENDENTES = Object.freeze([
  { nome: 'DateInput', mask: 'date' },
  { nome: 'TimeInput', mask: 'time' },
  { nome: 'CpfInput', mask: 'cpf' },
  { nome: 'CnpjInput', mask: 'cnpj' },
  { nome: 'PhoneInput', mask: 'phone' },
  { nome: 'CepInput', mask: 'cep' },
]);
