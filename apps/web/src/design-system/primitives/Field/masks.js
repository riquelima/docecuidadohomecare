/**
 * masks.js — Registro de máscaras (arquitetura preparada, sem implementação)
 * ============================================================================
 * DS v1.0.0 · Cap. 4: "Os tipos de domínio são composições de `Input` com
 * máscara e validação — não implementações separadas."
 *
 * A Fase 2 prepara a arquitetura e **não implementa nenhuma máscara**. Este
 * módulo existe para que `DateInput`, `TimeInput`, `CurrencyInput`,
 * `CpfInput`, `CnpjInput`, `PhoneInput` e `CepInput` sejam, quando chegarem,
 * um registro de máscara e um preset — nunca um componente novo com regra
 * própria espalhada.
 *
 * Enquanto uma máscara não estiver registrada, `aplicarMascara()` devolve o
 * valor intacto e avisa em desenvolvimento. O campo continua funcionando como
 * texto — nada quebra, nada finge estar pronto.
 */

/** Máscaras que a especificação prevê (Cap. 4). Ordem da especificação. */
export const MASCARAS_PREVISTAS = Object.freeze([
  'cpf', 'cnpj', 'phone', 'cep', 'date', 'time', 'currency',
]);

/**
 * @typedef {object} Mascara
 * @property {(valor: string) => string} format    Aplica a formatação enquanto digita.
 * @property {(valor: string) => string} unformat  Devolve o valor cru para o domínio.
 * @property {(valor: string) => boolean} isValid  Validação de FORMATO (roda no blur).
 * @property {'left'|'right'} [align]              Alinhamento imposto pelo tipo.
 */

/** @type {Map<string, Mascara>} */
const registro = new Map();

/**
 * Registra uma máscara. Chamado pelas fases futuras — nunca por consumidor.
 * @param {string} nome Um de `MASCARAS_PREVISTAS`.
 * @param {Mascara} mascara
 */
export function registrarMascara(nome, mascara) {
  if (!MASCARAS_PREVISTAS.includes(nome)) {
    throw new Error(
      `[design-system/masks] "${nome}" não está prevista no Cap. 4. Máscara nova exige governança (Cap. 15).`,
    );
  }
  registro.set(nome, mascara);
}

/** @param {string} nome */
export const temMascara = (nome) => registro.has(nome);

/** Lista das máscaras efetivamente registradas. Vazia na Fase 2. */
export const mascarasRegistradas = () => [...registro.keys()];

const avisado = new Set();

/**
 * Aplica a máscara ao valor. Sem máscara registrada, devolve o valor intacto.
 * @param {string|undefined} nome
 * @param {string} valor
 * @returns {string}
 */
export function aplicarMascara(nome, valor) {
  if (!nome) return valor;
  const mascara = registro.get(nome);
  if (mascara) return mascara.format(valor);
  if (import.meta.env?.DEV && !avisado.has(nome)) {
    avisado.add(nome);
    console.warn(
      `[design-system/Field] máscara "${nome}" ainda não foi implementada — o campo aceita texto livre. A Fase 2 prepara a arquitetura e não implementa máscaras.`,
    );
  }
  return valor;
}

/**
 * Alinhamento imposto pelo tipo do dado. Número e moeda vão à direita
 * (Cap. 4), mesmo antes de a máscara existir.
 * @param {string|undefined} nome
 * @param {string|undefined} type
 * @returns {'left'|'right'}
 */
export function alinhamentoDe(nome, type) {
  const mascara = nome ? registro.get(nome) : undefined;
  if (mascara?.align) return mascara.align;
  if (nome === 'currency' || type === 'number') return 'right';
  return 'left';
}

/** Apenas para teste: devolve o registro ao estado inicial. */
export function _limparRegistro() {
  registro.clear();
  avisado.clear();
}
