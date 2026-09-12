/**
 * documentos-premium/viewModel/formatar.js — SDP-PO-014.
 *
 * FONTE ÚNICA DE FORMATAÇÃO da camada documental premium.
 *
 * Toda formatação acontece AQUI, na construção do view-model, e nunca nos
 * renderers. Os renderers recebem strings já prontas e as escrevem. Essa é a
 * razão estrutural pela qual PDF e DOCX não podem divergir em moeda, data ou
 * rótulo: não existe um segundo lugar onde formatar.
 *
 * O pipeline legado tinha o problema oposto e ele custou uma geração
 * quebrada em produção: o mapper pré-formatava `valorTotal` com `formatBRL`,
 * o catálogo do template declarava o campo como `tipo:'moeda'`, e o motor
 * tentava formatar de novo a string já formatada — o parser numérico
 * rejeitava, o Callout resolvia vazio e a renderização inteira caía com
 * `ERR_CONTEUDO_VAZIO`. Formatar duas vezes é sempre um bug esperando data.
 */

const LOCALE = 'pt-BR';

const MOEDA = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const NUMERO = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

/** Converte para número aceitando number, string numérica e string pt-BR. */
export function paraNumero(valor) {
  if (valor == null || valor === '') return null;
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  const texto = String(valor).trim();
  if (!texto) return null;
  const limpo = texto
    .replace(/[R$\s ]/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  const n = Number(limpo);
  return Number.isFinite(n) ? n : null;
}

/**
 * Moeda. Ausência de valor devolve string vazia — NUNCA "R$ 0,00".
 * Zero fantasma num documento comercial é informação falsa, não um zero.
 */
export function moeda(valor) {
  const n = paraNumero(valor);
  if (n == null) return '';
  return MOEDA.format(n);
}

export function numero(valor) {
  const n = paraNumero(valor);
  if (n == null) return '';
  return NUMERO.format(n);
}

/** Data em dd/mm/aaaa a partir de ISO, Date ou string já formatada. */
export function data(valor) {
  if (!valor) return '';
  if (valor instanceof Date) return formatarData(valor);
  const texto = String(valor).trim();
  if (!texto) return '';
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(texto)) return texto;
  const iso = texto.length >= 10 ? texto.slice(0, 10) : texto;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  const d = new Date(texto);
  if (Number.isNaN(d.getTime())) return texto;
  return formatarData(d);
}

/**
 * Data acrescida de N dias CORRIDOS, no formato do documento.
 *
 * Usada para a validade da proposta, que o PO definiu como emissão + 10 dias
 * corridos (decisão de 15/08, 6ª rodada). A conta é feita em UTC e por
 * milissegundos justamente para não passar perto de fuso e horário de verão:
 * somar 10 a `getDate()` num objeto local produz o dia errado nas datas em
 * que o relógio muda, e "errado" aqui é uma proposta que vence um dia antes
 * do que o cliente leu.
 *
 * @param {string|Date} valor data base
 * @param {number} dias
 * @returns {string} dd/mm/aaaa, ou '' quando não há data base
 */
export function dataMaisDias(valor, dias) {
  if (!valor) return '';
  const base = paraDataUtc(valor);
  if (!base) return '';
  const alvo = new Date(base.getTime() + dias * 24 * 60 * 60 * 1000);
  const dia = String(alvo.getUTCDate()).padStart(2, '0');
  const mes = String(alvo.getUTCMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${alvo.getUTCFullYear()}`;
}

/** Converte para um Date em UTC, aceitando ISO, dd/mm/aaaa ou Date. */
function paraDataUtc(valor) {
  if (valor instanceof Date) {
    return Number.isNaN(valor.getTime())
      ? null
      : new Date(Date.UTC(valor.getFullYear(), valor.getMonth(), valor.getDate()));
  }
  const t = String(valor).trim();
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t);
  if (br) return new Date(Date.UTC(Number(br[3]), Number(br[2]) - 1, Number(br[1])));
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (iso) return new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
  const d = new Date(t);
  return Number.isNaN(d.getTime())
    ? null
    : new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

function formatarData(d) {
  const dia = String(d.getDate()).padStart(2, '0');
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${d.getFullYear()}`;
}

/** Texto simples: apara e colapsa espaços; vazio vira string vazia. */
export function texto(valor) {
  if (valor == null) return '';
  return String(valor).replace(/\s+/g, ' ').trim();
}

/**
 * Telefone brasileiro no formato do documento.
 *
 * O cadastro guarda "(16) 8125-8339" — oito dígitos, o formato anterior à
 * adição do nono dígito nos celulares. Escrever o 9 à mão no cadastro
 * resolveria um documento; a regra resolve todos, e resolve também os
 * cadastros que já vierem com onze dígitos.
 *
 * A regra é a da própria numeração: em celular o assinante tem nove dígitos
 * e o primeiro é 9; nos cadastros antigos de oito dígitos o primeiro é 6, 7,
 * 8 ou 9. Fixo tem oito e começa em 2..5 — e não recebe nono dígito nenhum.
 *
 *   (16) 8125-8339  →  (16) 9 8125-8339
 *   (16) 98125-8339 →  (16) 9 8125-8339
 *   (16) 3512-4000  →  (16) 3512-4000
 *
 * O nono dígito é separado por ESPAÇO, não por ponto (ajuste do PO, 5ª
 * rodada): o ponto lia como parte do número.
 */
export function telefoneBr(valor) {
  const digitos = String(valor ?? '').replace(/\D+/g, '');
  if (digitos.length < 10) return texto(valor);
  const ddd = digitos.slice(0, 2);
  let assinante = digitos.slice(2);

  const movel = /^[6-9]/.test(assinante);
  if (!movel) {
    if (assinante.length !== 8) return texto(valor);
    return `(${ddd}) ${assinante.slice(0, 4)}-${assinante.slice(4)}`;
  }
  if (assinante.length === 8) assinante = `9${assinante}`;
  if (assinante.length !== 9) return texto(valor);
  return `(${ddd}) ${assinante[0]} ${assinante.slice(1, 5)}-${assinante.slice(5)}`;
}

/** Junta partes não vazias com um separador, sem separadores órfãos. */
export function juntar(partes, separador = ' · ') {
  return (partes || []).map((p) => texto(p)).filter(Boolean).join(separador);
}

/** Rótulo de versão da proposta, sempre no mesmo formato. */
export function versaoProposta(valor) {
  const n = paraNumero(valor);
  if (n == null) return 'V1';
  return `V${Math.trunc(n)}`;
}

export function percentual(valor) {
  const n = paraNumero(valor);
  if (n == null) return '';
  return `${NUMERO.format(n)}%`;
}
