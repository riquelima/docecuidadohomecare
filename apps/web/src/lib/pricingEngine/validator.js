/**
 * pricingEngine/validator.js
 * Validações de entrada do Motor de Precificação Comercial (EPIC-COM-002).
 *
 * Módulo PURO — zero IO. Única implementação oficial das validações de
 * precificação; nunca duplicar estas checagens em telas/componentes.
 */

import { toNum, PE_ERROR_CODES, PE_MESSAGES } from './errorCodes.js';
import { TIPOS_ATENDIMENTO, PERIODICIDADES, CICLOS } from './calculator.js';

const PERIODOS_QUE_EXIGEM_INTERVALO = new Set([
  TIPOS_ATENDIMENTO.FINAIS_DE_SEMANA,
  TIPOS_ATENDIMENTO.DIAS_PERSONALIZADOS,
]);

/**
 * Valida a entrada completa do motor de precificação. Nunca lança — sempre
 * retorna `{ valido, problemas }`, com `problemas` sendo uma lista (pode ter
 * mais de um problema simultâneo, ex.: valor negativo + tipo desconhecido).
 *
 * @param {object} entrada
 * @returns {{ valido:boolean, problemas: {codigo:string, mensagem:string}[] }}
 */
export function validarEntrada(entrada = {}) {
  const problemas = [];
  const {
    valorPlantao, tipoAtendimento, periodicidade, ciclo,
    dataInicio, dataFim, diasSelecionados, quantidadePersonalizada,
  } = entrada;

  // ── Valor do plantão: obrigatório, > 0, nunca negativo ──────────────────
  if (valorPlantao === undefined || valorPlantao === null || valorPlantao === '') {
    problemas.push({ codigo: PE_ERROR_CODES.PE001, mensagem: PE_MESSAGES[PE_ERROR_CODES.PE001] });
  } else {
    const valor = toNum(valorPlantao);
    if (valor < 0) {
      problemas.push({ codigo: PE_ERROR_CODES.PE001, mensagem: 'Valor do plantão não pode ser negativo.' });
    } else if (valor === 0) {
      problemas.push({ codigo: PE_ERROR_CODES.PE001, mensagem: 'Valor do plantão deve ser maior que zero.' });
    }
  }

  // ── Tipo de atendimento (escala) válido ─────────────────────────────────
  if (!Object.values(TIPOS_ATENDIMENTO).includes(tipoAtendimento)) {
    problemas.push({
      codigo: PE_ERROR_CODES.PE003,
      mensagem: `Tipo de atendimento desconhecido: "${tipoAtendimento}".`,
    });
  }

  // ── Periodicidade / ciclo válidos (quando informados — default é mensal) ─
  if (periodicidade !== undefined && !Object.values(PERIODICIDADES).includes(periodicidade)) {
    problemas.push({
      codigo: PE_ERROR_CODES.PE004,
      mensagem: `Periodicidade desconhecida: "${periodicidade}".`,
    });
  }
  if (ciclo !== undefined && !Object.values(CICLOS).includes(ciclo)) {
    problemas.push({
      codigo: PE_ERROR_CODES.PE004,
      mensagem: `Ciclo desconhecido: "${ciclo}".`,
    });
  }

  // ── Escala/dias coerentes ────────────────────────────────────────────────
  if (PERIODOS_QUE_EXIGEM_INTERVALO.has(tipoAtendimento)) {
    if (!dataInicio || !dataFim) {
      problemas.push({ codigo: PE_ERROR_CODES.PE008, mensagem: PE_MESSAGES[PE_ERROR_CODES.PE008] });
    } else {
      const ini = new Date(`${String(dataInicio).slice(0, 10)}T12:00:00`);
      const fim = new Date(`${String(dataFim).slice(0, 10)}T12:00:00`);
      if (isNaN(ini.getTime()) || isNaN(fim.getTime())) {
        problemas.push({ codigo: PE_ERROR_CODES.PE005, mensagem: 'dataInicio/dataFim inválidas.' });
      } else if (fim < ini) {
        problemas.push({ codigo: PE_ERROR_CODES.PE005, mensagem: 'dataFim não pode ser anterior a dataInicio.' });
      }
    }
  }

  if (tipoAtendimento === TIPOS_ATENDIMENTO.DIAS_PERSONALIZADOS) {
    if (!Array.isArray(diasSelecionados) || diasSelecionados.length === 0) {
      problemas.push({ codigo: PE_ERROR_CODES.PE006, mensagem: PE_MESSAGES[PE_ERROR_CODES.PE006] });
    } else if (diasSelecionados.some(d => !Number.isInteger(d) || d < 0 || d > 6)) {
      problemas.push({ codigo: PE_ERROR_CODES.PE006, mensagem: PE_MESSAGES[PE_ERROR_CODES.PE006] });
    }
  }

  // ── Quantidade personalizada: obrigatória, > 0, nunca negativa ──────────
  if (tipoAtendimento === TIPOS_ATENDIMENTO.QUANTIDADE_PERSONALIZADA) {
    if (quantidadePersonalizada === undefined || quantidadePersonalizada === null || quantidadePersonalizada === '') {
      problemas.push({ codigo: PE_ERROR_CODES.PE007, mensagem: PE_MESSAGES[PE_ERROR_CODES.PE007] });
    } else {
      const qtd = toNum(quantidadePersonalizada);
      if (qtd < 0) {
        problemas.push({ codigo: PE_ERROR_CODES.PE002, mensagem: 'Quantidade personalizada não pode ser negativa.' });
      } else if (qtd === 0) {
        problemas.push({ codigo: PE_ERROR_CODES.PE002, mensagem: 'Quantidade personalizada deve ser maior que zero.' });
      }
    }
  }

  return { valido: problemas.length === 0, problemas };
}
