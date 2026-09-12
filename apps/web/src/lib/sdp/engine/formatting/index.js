/**
 * SDP · Formatting — formatação de valores por tipoDado/locale (10 §3 Etapa 2)
 * Especificação congelada: 10_PLACEHOLDER_ENGINE.md §3 (Etapa 2) · Implementado no B5.
 *
 * CONTRATO (10 §3 Etapa 2 · redação DDS-0.7A/AR-05):
 *  - formatação é DE DADO, nunca de estilo (aparência é do DDS — SC-DS-04);
 *  - formatos são NOMEADOS e centralizados — nenhum formato ad-hoc em template;
 *  - determinística: mesma entrada → mesma saída, sempre (base da suíte-sentinela);
 *  - valor AUSENTE ou de TIPO INCOMPATÍVEL atravessa esta etapa INTOCADO — esta
 *    etapa nunca formata, mascara nem lança erro sobre entrada inválida; o
 *    veredito de obrigatoriedade/tipo é EXCLUSIVO da Etapa 3 (Validar), no
 *    Placeholder Engine (`engine/placeholder/index.js`);
 *  - o único erro desta etapa é `ERR_FORMATO_DESCONHECIDO` — falha de CATÁLOGO
 *    (nome de formato inexistente), nunca falha de DADO.
 *
 * ISOLAMENTO (04 §0 do bloco): "O Formatting Engine nunca deverá conhecer
 * Placeholders. Ele apenas recebe valor e formato." — este módulo não importa
 * nada do Placeholder Engine nem conhece sintaxe `{{...}}`; é usado tanto pelo
 * pipeline de placeholders quanto, no futuro, por qualquer chamador que tenha
 * um valor bruto e um nome de formato.
 *
 * Locale: pt-BR fixo (10 §3 — "locale pt-BR padrão"); todos os formatadores
 * são puros e independentes de fuso horário/hora do sistema (nenhuma
 * dependência de `Date.now()`), condição de determinismo (10 §4.2).
 *
 * FRONTEIRA: módulo interno da SDP — consumo externo somente via Document API
 * (SC-ARQ-02 · CT-04). Import direto externo é violação (CT-04).
 */
import { ERR, SdpError } from '../document-api/error-codes.js';
import { TIPOS_DADO } from '../document-api/node-types.js';

export const SDP_MODULE = Object.freeze({
  nome: 'Formatting',
  camada: 'engine',
  especificacao: '10_PLACEHOLDER_ENGINE.md §3 (Etapa 2)',
  implementadoEm: 'B5',
  implementado: true,
});

/* ── Utilitários puros de composição (sem dependência de ambiente) ────────── */

const somenteDigitos = (v) => String(v).replace(/\D/g, '');
const ehTexto = (v) => typeof v === 'string';
const ehNumerico = (v) => typeof v === 'number' && Number.isFinite(v);
const paraNumero = (v) => {
  if (ehNumerico(v)) return v;
  if (ehTexto(v) && /^-?\d+(\.\d+)?$/.test(v.trim())) return Number(v.trim());
  return null;
};

const CONECTORES_NOME = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);

function capitalizarPalavra(palavra) {
  if (palavra.length === 0) return palavra;
  return palavra[0].toUpperCase() + palavra.slice(1).toLowerCase();
}

/* ── Formatadores nomeados (10 §3 · retornam string em sucesso, `null` se o
 *    valor recebido for de tipo incompatível com o formato — nunca lançam) ── */

const FORMATADORES = Object.freeze({
  /** Identidade textual — default de qualquer campo sem tipoDado declarado. */
  texto(valor) {
    if (typeof valor === 'object') return null; // objeto/array não é texto de exibição
    return String(valor).trim();
  },

  /**
   * Data → "DD/MM/AAAA". Aceita Date, string ISO ("AAAA-MM-DD..." — parse
   * literal dos dígitos, SEM criar objeto Date, imune a fuso horário) ou
   * string já no formato de exibição (passthrough idempotente).
   */
  data(valor) {
    if (valor instanceof Date) {
      if (Number.isNaN(valor.getTime())) return null;
      const dd = String(valor.getUTCDate()).padStart(2, '0');
      const mm = String(valor.getUTCMonth() + 1).padStart(2, '0');
      const aaaa = valor.getUTCFullYear();
      return `${dd}/${mm}/${aaaa}`;
    }
    if (!ehTexto(valor)) return null;
    const iso = valor.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
    const jaFormatada = valor.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (jaFormatada) return valor.trim();
    return null;
  },

  /**
   * Moeda BRL → "R$ 1.500,00" (Intl determinístico, pt-BR fixo). O ICU
   * insere um espaço especial (NBSP/narrow-NBSP) entre o símbolo e o valor;
   * normalizado (via  / ) para espaço comum — mesma string em
   * qualquer runtime/ICU (determinismo).
   */
  moeda(valor) {
    // SDP-PO-013 (13/08/2026): tolerância a valor JÁ formatado em BRL
    // ("R$ 1.500,00" — ex.: mapper legado que pré-formatava). Mesma
    // filosofia do `jaFormatada` do formatador de data: reconhece o
    // formato final, extrai o número e re-formata pela via única — a
    // string de saída é sempre a do motor, nunca a de quem chamou.
    if (ehTexto(valor)) {
      const brl = valor.trim().match(/^R\$\s?(-?[\d.]+),(\d{2})$/);
      if (brl) {
        const numeroBrl = Number(`${brl[1].replace(/\./g, '')}.${brl[2]}`);
        if (Number.isFinite(numeroBrl)) {
          return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
            .format(numeroBrl)
            .replace(/[\u00a0\u202f]/g, ' ');
        }
      }
    }
    const numero = paraNumero(valor);
    if (numero === null) return null;
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
      .format(numero)
      .replace(/[  ]/g, ' ');
  },

  /**
   * Percentual → "12,5%". Contrato explícito: o valor já é expresso em
   * UNIDADES DE PERCENTUAL (ex.: 12.5 representa 12,5%) — não é uma fração
   * 0..1. Até 2 casas decimais, sem zeros à direita supérfluos.
   */
  percentual(valor) {
    const numero = paraNumero(valor);
    if (numero === null) return null;
    return `${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(numero)}%`;
  },

  /** CPF (11 dígitos) ou CNPJ (14 dígitos) → formato fiscal padrão. */
  cpfCnpj(valor) {
    if (!ehTexto(valor) && !ehNumerico(valor)) return null;
    const d = somenteDigitos(valor);
    if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
    return null;
  },

  /** Telefone nacional (10 ou 11 dígitos, com DDD) → "(DD) NNNN(N)-NNNN". */
  telefone(valor) {
    if (!ehTexto(valor) && !ehNumerico(valor)) return null;
    const d = somenteDigitos(valor);
    if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    return null;
  },

  /** CEP (8 dígitos) → "NNNNN-NNN". */
  cep(valor) {
    if (!ehTexto(valor) && !ehNumerico(valor)) return null;
    const d = somenteDigitos(valor);
    if (d.length !== 8) return null;
    return d.replace(/(\d{5})(\d{3})/, '$1-$2');
  },

  /**
   * Endereço estruturado (forma do CompanyTheme.address — 07 §2: logradouro,
   * numero, complemento, cidade, uf, cep) → linha única de exibição. String
   * literal é aceita como passthrough (endereço já pré-formatado é uso
   * válido). Qualquer outra forma é incompatível.
   */
  endereco(valor) {
    if (ehTexto(valor)) return valor.trim();
    if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return null;
    const { logradouro, numero, complemento, cidade, uf, cep } = valor;
    if (!logradouro && !cidade) return null;
    const partes = [];
    if (logradouro) partes.push(numero ? `${logradouro}, ${numero}` : logradouro);
    if (complemento) partes.push(complemento);
    const linha1 = partes.join(' - ');
    const cidadeUf = [cidade, uf].filter(Boolean).join('/');
    const cepFormatado = cep ? (FORMATADORES.cep(cep) ?? cep) : null;
    const linha2 = [cidadeUf, cepFormatado].filter(Boolean).join(' - ');
    return [linha1, linha2].filter(Boolean).join(' - ');
  },

  /** Nome próprio — capitaliza palavras, mantém conectores em minúsculas. */
  nomeCompleto(valor) {
    if (!ehTexto(valor)) return null;
    const palavras = valor.trim().split(/\s+/).filter(Boolean);
    if (palavras.length === 0) return null;
    return palavras
      .map((p, i) => (i > 0 && CONECTORES_NOME.has(p.toLowerCase()) ? p.toLowerCase() : capitalizarPalavra(p)))
      .join(' ');
  },

  /** Caixa alta. */
  caixaAlta(valor) {
    if (!ehTexto(valor)) return null;
    return valor.toUpperCase();
  },

  /** Caixa baixa. */
  caixaBaixa(valor) {
    if (!ehTexto(valor)) return null;
    return valor.toLowerCase();
  },

  /** Capitalização — Title Case simples, sem exceção de conectores (distinto de nomeCompleto). */
  capitalizado(valor) {
    if (!ehTexto(valor)) return null;
    const palavras = valor.trim().split(/\s+/).filter(Boolean);
    if (palavras.length === 0) return null;
    return palavras.map(capitalizarPalavra).join(' ');
  },
});

export const FORMATOS_DISPONIVEIS = Object.freeze(Object.keys(FORMATADORES));

/**
 * Formata um valor por nome de formato. Contrato (10 §3 Etapa 2):
 *  - formato inexistente no catálogo → lança `ERR_FORMATO_DESCONHECIDO` (falha
 *    de catálogo, não de dado);
 *  - valor ausente (`undefined`/`null`/`''`) → `{ ok: false, motivo: 'ausente', valor }`
 *    (atravessa intocado — quem decide se isso é erro é a Etapa 3/Validar);
 *  - valor de tipo incompatível com o formato → `{ ok: false, motivo: 'tipo-incompativel', valor }`
 *    (idem — nunca lança, nunca mascara);
 *  - sucesso → `{ ok: true, valor: <string formatada> }`.
 */
export function formatarValor(valor, formato) {
  const nomeFormato = formato ?? 'texto';
  const formatador = FORMATADORES[nomeFormato];
  if (!formatador) {
    throw new SdpError(
      ERR.FORMATO_DESCONHECIDO,
      `formato desconhecido: "${nomeFormato}" (catálogo: ${FORMATOS_DISPONIVEIS.join(', ')})`,
      { formato: nomeFormato },
    );
  }
  if (valor === undefined || valor === null || valor === '') {
    return Object.freeze({ ok: false, motivo: 'ausente', valor });
  }
  const resultado = formatador(valor);
  if (resultado === null) {
    return Object.freeze({ ok: false, motivo: 'tipo-incompativel', valor });
  }
  return Object.freeze({ ok: true, valor: resultado });
}

/* Coerência fail-fast no load: TIPOS_DADO (node-types/B1) ↔ FORMATADORES (B5) 1:1
 * — nenhum tipoDado sem formatador correspondente, e vice-versa. */
for (const tipo of TIPOS_DADO) {
  if (!(tipo in FORMATADORES)) {
    throw new SdpError(ERR.FORMATO_DESCONHECIDO, `tipoDado "${tipo}" (node-types) sem formatador correspondente em Formatting — coerência B1↔B5 quebrada`, { tipo });
  }
}
for (const nome of FORMATOS_DISPONIVEIS) {
  if (!TIPOS_DADO.includes(nome)) {
    throw new SdpError(ERR.FORMATO_DESCONHECIDO, `formatador "${nome}" (Formatting/B5) sem tipoDado correspondente em node-types — coerência B1↔B5 quebrada`, { nome });
  }
}
