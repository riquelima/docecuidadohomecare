/**
 * escalaEngine/validator.js
 *
 * Camada de validação do Motor de Escalas Configurável.
 *
 * PRINCÍPIOS:
 *   • Nunca lança exceções para erros de negócio.
 *   • Sempre retorna { valido: boolean, erros: ValidacaoErro[], avisos: ValidacaoAviso[] }
 *   • Independente da interface — pode ser chamado de qualquer módulo.
 *   • Qualquer geração de atendimento DEVE passar por validarPacienteParaGeracao().
 *
 * Funções exportadas:
 *   validarTurno(dados, [contexto])
 *   validarTipoAtendimento(dados, [contexto])
 *   validarTipoEscala(dados, [contexto])
 *   validarRegraEscala(dados, [contexto])
 *   validarPacienteParaGeracao(paciente, escala, [cuidadorasMap])
 *   validarEscalaPadrao(escala, [cuidadorasMap])
 *   validarPeriodoGeracao(startDate, endDate)
 *   verificarExcecaoPaciente(paciente)
 *
 * ZERO imports externos — apenas imports internos do escalaEngine.
 *
 * Sprint M2 — EscalaValidator
 */

import { CODIGOS_ERRO, criarErro, criarAviso } from './errorCodes';
import { logValidacao } from './logger';
import { bre } from '@/lib/businessRulesEngine'; // M5 — BRE integration

// ── Constantes ────────────────────────────────────────────────────────────────

/** Dias de semana válidos. */
const DIAS_VALIDOS = new Set(['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom']);

/** Tipos de repetição válidos para tipos_escala. */
const REPETICOES_VALIDAS = new Set(['rotativo', 'fixo', '24x24', '24x48', '5x2', '6x1', 'personalizado']);

/** Período máximo recomendado em dias. */
const MAX_DIAS_GERACAO = 366;

/** Padrão de código aceito (letras, números, _ ou -). */
const RE_CODIGO = /^[a-zA-Z0-9_-]+$/;

/** Padrão de hora HH:MM. */
const RE_HORA = /^([0-1]?\d|2[0-3]):[0-5]\d$/;

// ── Tipos de exceção (dados — UI futura Sprint M2) ────────────────────────────
export const TIPOS_EXCECAO = {
  SUSPENSAO_TEMPORARIA: 'suspensao_temporaria',
  HOSPITALIZACAO:       'hospitalizacao',
  FERIAS_CUIDADORA:     'ferias_cuidadora',
  AFASTAMENTO:          'afastamento',
  VIAGEM_PACIENTE:      'viagem_paciente',
  RESCISAO_CONTRATO:    'rescisao_contrato',
};

// ── Utilitário interno ────────────────────────────────────────────────────────

/**
 * Calcula a diferença em horas entre dois horários HH:MM.
 * Suporta turno noturno (ex: 19:00 → 07:00 = 12h).
 *
 * @param {string} inicio - "HH:MM"
 * @param {string} fim    - "HH:MM"
 * @returns {number|null} horas ou null se inválido
 */
function _calcularDuracao(inicio, fim) {
  if (!RE_HORA.test(inicio) || !RE_HORA.test(fim)) return null;
  const [hi, mi] = inicio.split(':').map(Number);
  const [hf, mf] = fim.split(':').map(Number);
  const minI = hi * 60 + mi;
  const minF = hf * 60 + mf;
  const diff = minF >= minI ? (minF - minI) / 60 : (minF + 1440 - minI) / 60;
  return Math.round(diff * 100) / 100;
}

/**
 * Compara dois intervalos HH:MM e verifica sobreposição.
 * @returns {boolean}
 */
function _intervalosSesobrepoem(ini1, fim1, ini2, fim2) {
  // Converte para minutos absolutos (aceita turno noturno passando da meia-noite)
  const toMin = (h) => {
    const [hh, mm] = h.split(':').map(Number);
    return hh * 60 + mm;
  };
  const a1 = toMin(ini1), b1 = toMin(fim1);
  const a2 = toMin(ini2), b2 = toMin(fim2);
  // Converte para duração linear (turno noturno adiciona 1440 ao fim se fim < início)
  const fb1 = b1 < a1 ? b1 + 1440 : b1;
  const fb2 = b2 < a2 ? b2 + 1440 : b2;
  return a1 < fb2 && a2 < fb1;
}

// ═════════════════════════════════════════════════════════════════════════════
// 1. VALIDAR TURNO
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Valida um registro de turno antes de salvar.
 *
 * @param {object} dados    - Campos do turno
 * @param {object} [ctx={}] - Contexto extra para logging: { turnosExistentes }
 * @returns {{ valido: boolean, erros: object[], avisos: object[] }}
 */
export function validarTurno(dados, ctx = {}) {
  const erros  = [];
  const avisos = [];

  // ── Campos obrigatórios ──
  if (!dados?.nome?.trim())   erros.push(criarErro('ESC001', { campo: 'nome',   descricao: 'Nome é obrigatório.' }));
  if (!dados?.codigo?.trim()) erros.push(criarErro('ESC001', { campo: 'codigo', descricao: 'Código é obrigatório.' }));

  if (dados?.codigo && !RE_CODIGO.test(dados.codigo)) {
    erros.push(criarErro('ESC001', {
      campo:    'codigo',
      descricao: 'Código deve conter apenas letras, números, _ ou -.',
    }));
  }

  // ── Horários (obrigatórios para não-personalizado) ──
  const isPersonalizado = dados?.codigo === 'personalizado' || dados?.tipo === 'personalizado';
  if (!isPersonalizado) {
    if (!dados?.hora_inicio?.trim()) erros.push(criarErro('ESC003'));
    if (!dados?.hora_fim?.trim())    erros.push(criarErro('ESC004'));
  }

  if (dados?.hora_inicio && !RE_HORA.test(dados.hora_inicio)) {
    erros.push(criarErro('ESC003', { descricao: 'Hora de início em formato inválido (esperado HH:MM).' }));
  }
  if (dados?.hora_fim && !RE_HORA.test(dados.hora_fim)) {
    erros.push(criarErro('ESC004', { descricao: 'Hora de fim em formato inválido (esperado HH:MM).' }));
  }

  // ── Duração ──
  if (dados?.duracao_horas != null) {
    const h = Number(dados.duracao_horas);
    if (isNaN(h) || h < 0 || h > 24) {
      erros.push(criarErro('ESC001', {
        campo:    'duracao_horas',
        descricao: 'Duração deve ser entre 0 e 24 horas.',
      }));
    } else if (h > 0 && h < 1) {
      avisos.push(criarAviso('AW003', { duracao_horas: h }));
    }

    // Verificar compatibilidade entre duração e horários
    if (dados.hora_inicio && dados.hora_fim && RE_HORA.test(dados.hora_inicio) && RE_HORA.test(dados.hora_fim)) {
      const duracaoCalc = _calcularDuracao(dados.hora_inicio, dados.hora_fim);
      if (duracaoCalc !== null && Math.abs(duracaoCalc - h) > 0.1) {
        avisos.push(criarAviso('ESC005', {
          duracao_informada:  h,
          duracao_calculada:  duracaoCalc,
          sugestao: `A duração calculada é ${duracaoCalc}h, mas ${h}h foi informado.`,
        }));
      }
    }
  }

  // ── Turno inativo em uso ──
  if (dados?.ativo === false) {
    avisos.push(criarAviso('ESC006', { codigo: dados.codigo }));
  }

  // ── Duplicidade (se contexto fornecido) ──
  if (ctx.turnosExistentes && dados?.codigo) {
    const existe = ctx.turnosExistentes.some(
      t => t.codigo === dados.codigo && t.id !== dados.id
    );
    if (existe) erros.push(criarErro('ESC007', { codigo: dados.codigo }));
  }

  // ── Sobreposição (se lista de outros turnos fornecida) ──
  if (ctx.outrosTurnos && dados?.hora_inicio && dados?.hora_fim) {
    for (const outro of ctx.outrosTurnos) {
      if (!outro.hora_inicio || !outro.hora_fim) continue;
      if (outro.id === dados.id) continue;
      if (_intervalosSesobrepoem(dados.hora_inicio, dados.hora_fim, outro.hora_inicio, outro.hora_fim)) {
        avisos.push(criarAviso('ESC002', {
          turno_a: dados.codigo,
          turno_b: outro.codigo,
          sugestao: `"${dados.nome}" (${dados.hora_inicio}–${dados.hora_fim}) sobrepõe "${outro.nome}" (${outro.hora_inicio}–${outro.hora_fim}).`,
        }));
      }
    }
  }

  const resultado = { valido: erros.length === 0, erros, avisos };
  logValidacao('validarTurno', resultado, { codigo: dados?.codigo, ...ctx });
  return resultado;
}

// ═════════════════════════════════════════════════════════════════════════════
// 2. VALIDAR TIPO DE ATENDIMENTO
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Valida um registro de tipo_atendimento antes de salvar.
 *
 * @param {object} dados
 * @param {object} [ctx={}] - { existentes: [] } para verificar duplicidade
 * @returns {{ valido: boolean, erros: object[], avisos: object[] }}
 */
export function validarTipoAtendimento(dados, ctx = {}) {
  const erros  = [];
  const avisos = [];

  // ── Campos obrigatórios ──
  if (!dados?.nome?.trim())   erros.push(criarErro('ESC008', { campo: 'nome',   descricao: 'Nome é obrigatório.' }));
  if (!dados?.codigo?.trim()) erros.push(criarErro('ESC008', { campo: 'codigo', descricao: 'Código é obrigatório.' }));

  if (dados?.codigo && !RE_CODIGO.test(dados.codigo)) {
    erros.push(criarErro('ESC008', { campo: 'codigo', descricao: 'Código deve conter apenas letras, números, _ ou -.' }));
  }

  // ── Tipo ativo ──
  if (dados?.ativo === false) {
    avisos.push(criarAviso('ESC010', { codigo: dados.codigo }));
  }

  // ── Dias da semana ──
  const diasValidos = Array.isArray(dados?.dias_semana)
    ? dados.dias_semana.filter(d => DIAS_VALIDOS.has(d))
    : [];

  const excluidos = ['avulsos', 'personalizado'];
  if (!excluidos.includes(dados?.codigo)) {
    if (!Array.isArray(dados?.dias_semana) || diasValidos.length === 0) {
      avisos.push(criarAviso('AW004', { codigo: dados?.codigo }));
    }
  }

  // ── Turnos associados ──
  if (!dados?.turnos_ids || dados.turnos_ids.length === 0) {
    if (dados?.codigo !== 'personalizado') {
      erros.push(criarErro('ESC009', { codigo: dados?.codigo }));
    }
  }

  // ── Duplicidade ──
  if (ctx.existentes && dados?.codigo) {
    const existe = ctx.existentes.some(t => t.codigo === dados.codigo && t.id !== dados.id);
    if (existe) erros.push(criarErro('ESC008', {
      descricao: `Já existe um tipo de atendimento com o código "${dados.codigo}".`,
    }));
  }

  // ── Sem regra vinculada (aviso — requer contexto) ──
  if (ctx.regras) {
    const temRegra = ctx.regras.some(
      r => r.tipo_atendimento_id === dados.id && r.ativo !== false
    );
    if (!temRegra) {
      avisos.push(criarAviso('ESC011', { codigo: dados?.codigo }));
    }
  }

  const resultado = { valido: erros.length === 0, erros, avisos };
  logValidacao('validarTipoAtendimento', resultado, { codigo: dados?.codigo });
  return resultado;
}

// ═════════════════════════════════════════════════════════════════════════════
// 3. VALIDAR TIPO DE ESCALA
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Valida um registro de tipo_escala antes de salvar.
 *
 * @param {object} dados
 * @param {object} [ctx={}]
 * @returns {{ valido: boolean, erros: object[], avisos: object[] }}
 */
export function validarTipoEscala(dados, ctx = {}) {
  const erros  = [];
  const avisos = [];

  // ── Campos obrigatórios ──
  if (!dados?.nome?.trim())   erros.push(criarErro('ESC012', { campo: 'nome',   descricao: 'Nome é obrigatório.' }));
  if (!dados?.codigo?.trim()) erros.push(criarErro('ESC012', { campo: 'codigo', descricao: 'Código é obrigatório.' }));

  // ── Tipo ativo ──
  if (dados?.ativo === false) {
    avisos.push(criarAviso('ESC013', { codigo: dados?.codigo }));
  }

  // ── Repetição válida ──
  if (dados?.repeticao && !REPETICOES_VALIDAS.has(dados.repeticao)) {
    erros.push(criarErro('ESC015', { repeticao: dados.repeticao }));
  }

  // ── Dias de trabalho e descanso ──
  if (dados?.dias_trabalho != null) {
    const dt = Number(dados.dias_trabalho);
    if (isNaN(dt) || dt < 0) {
      erros.push(criarErro('ESC012', { campo: 'dias_trabalho', descricao: 'Dias de trabalho não pode ser negativo.' }));
    }
  }
  if (dados?.dias_descanso != null) {
    const dd = Number(dados.dias_descanso);
    if (isNaN(dd) || dd < 0) {
      erros.push(criarErro('ESC012', { campo: 'dias_descanso', descricao: 'Dias de descanso não pode ser negativo.' }));
    }
  }

  const dt = Number(dados?.dias_trabalho ?? 0);
  const dd = Number(dados?.dias_descanso ?? 0);
  if (!isNaN(dt) && !isNaN(dd) && dt + dd === 0
    && dados?.repeticao !== 'personalizado'
    && dados?.repeticao !== 'fixo') {
    avisos.push(criarAviso('AW003', {
      descricao: 'Ciclo trabalho+descanso = 0 dias. Verifique o tipo de repetição.',
    }));
  }

  // ── Vigência ──
  if (dados?.vigencia_inicio && dados?.vigencia_fim) {
    if (String(dados.vigencia_inicio) > String(dados.vigencia_fim)) {
      erros.push(criarErro('ESC014'));
    }
  }

  // ── Versão ──
  if (dados?.versao != null && String(dados.versao).trim() === '') {
    avisos.push(criarAviso('AW003', { descricao: 'Campo versão está vazio. Considere preencher para rastreabilidade.' }));
  }

  const resultado = { valido: erros.length === 0, erros, avisos };
  logValidacao('validarTipoEscala', resultado, { codigo: dados?.codigo });
  return resultado;
}

// ═════════════════════════════════════════════════════════════════════════════
// 4. VALIDAR REGRA DE ESCALA
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Valida um registro de regra_escala antes de salvar.
 *
 * @param {object} dados
 * @param {object} [ctx={}] - { regrasExistentes: [] } para detectar duplicidade e conflitos
 * @returns {{ valido: boolean, erros: object[], avisos: object[] }}
 */
export function validarRegraEscala(dados, ctx = {}) {
  const erros  = [];
  const avisos = [];

  // ── Campos obrigatórios ──
  if (!dados?.nome?.trim())   erros.push(criarErro('ESC016', { campo: 'nome',   descricao: 'Nome é obrigatório.' }));
  if (!dados?.codigo?.trim()) erros.push(criarErro('ESC016', { campo: 'codigo', descricao: 'Código é obrigatório.' }));

  if (!dados?.tipo_atendimento_id) {
    erros.push(criarErro('ESC008', { campo: 'tipo_atendimento_id', descricao: 'Tipo de Atendimento é obrigatório.' }));
  }
  if (!dados?.tipo_escala_id) {
    erros.push(criarErro('ESC012', { campo: 'tipo_escala_id', descricao: 'Tipo de Escala é obrigatório.' }));
  }

  // ── Profissionais min/max ──
  if (dados?.min_profissionais != null && dados?.max_profissionais != null) {
    const min = Number(dados.min_profissionais);
    const max = Number(dados.max_profissionais);
    if (!isNaN(min) && !isNaN(max) && min > max) {
      erros.push(criarErro('ESC018', { min, max }));
    }
  }

  // ── Vigência ──
  if (dados?.vigencia_inicio && dados?.vigencia_fim) {
    if (String(dados.vigencia_inicio) > String(dados.vigencia_fim)) {
      erros.push(criarErro('ESC014'));
    }
  }

  // ── Duplicidade e conflitos (requer contexto) ──
  if (ctx.regrasExistentes && dados?.tipo_atendimento_id && dados?.tipo_escala_id) {
    const duplicadas = ctx.regrasExistentes.filter(r =>
      r.id !== dados.id &&
      r.tipo_atendimento_id === dados.tipo_atendimento_id &&
      r.tipo_escala_id      === dados.tipo_escala_id &&
      r.ativo !== false
    );
    if (duplicadas.length > 0) {
      erros.push(criarErro('ESC016', {
        regra_existente: duplicadas[0].codigo || duplicadas[0].id,
      }));
    }

    // Conflito de prioridade (mesmo TA, prioridade igual)
    if (dados?.prioridade != null) {
      const conflitoPrioridade = ctx.regrasExistentes.filter(r =>
        r.id !== dados.id &&
        r.tipo_atendimento_id === dados.tipo_atendimento_id &&
        r.prioridade === Number(dados.prioridade) &&
        r.ativo !== false
      );
      if (conflitoPrioridade.length > 0) {
        avisos.push(criarAviso('ESC017', { prioridade: dados.prioridade }));
      }
    }
  }

  const resultado = { valido: erros.length === 0, erros, avisos };
  logValidacao('validarRegraEscala', resultado, { codigo: dados?.codigo });
  return resultado;
}

// ═════════════════════════════════════════════════════════════════════════════
// 5. VALIDAR ESCALA PADRÃO
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Valida a Escala Padrão de um paciente antes de salvar ou usar na geração.
 *
 * @param {object|null} escala       - Registro de escalas_padrao
 * @param {object}      [cuidadorasMap={}] - Map cuidadoraId → cuidadora (para verificar existência)
 * @returns {{ valido: boolean, erros: object[], avisos: object[] }}
 */
export function validarEscalaPadrao(escala, cuidadorasMap = {}) {
  const erros  = [];
  const avisos = [];

  if (!escala) {
    erros.push(criarErro('ESC020'));
    return { valido: false, erros, avisos };
  }

  const modosDiurno  = ['rotativo', 'fixo', '24x24'];
  const modosNoturno = ['rotativo', 'fixo'];

  // ── Modo diurno ──
  // BUG-E2E-013/BUG-E2E-019: 'nenhum' é o sentinela oficial de "esta escala
  // não tem turno Diurno configurado" — já usado e reconhecido em
  // generator.js (`if (!modo || modo === 'nenhum') return false;`) e é o
  // valor DEFAULT que EscalaPadraoForm.jsx envia quando o bloco Diurno nem é
  // renderizado (modalidade sem turno Diurno, ex.: "Noturno Todos os Dias",
  // "12x36 Noturno", "Personalizado" configurado só à noite). Antes desta
  // correção, este validador não reconhecia o sentinela e rejeitava
  // 'nenhum' como um valor de enum inválido (ESC015), bloqueando a
  // Escala Padrão de QUALQUER modalidade sem turno Diurno — mesmo com os
  // dados corretos. 'nenhum' nunca foi um valor de enum "errado": é a
  // ausência legítima de configuração, mesma semântica já aceita alhures.
  if (escala.diurno_modo && escala.diurno_modo !== 'nenhum' && !modosDiurno.includes(escala.diurno_modo)) {
    erros.push(criarErro('ESC015', {
      campo:    'diurno_modo',
      descricao: `Modo diurno inválido: "${escala.diurno_modo}". Valores aceitos: ${modosDiurno.join(', ')}.`,
    }));
  }

  // ── Cuidadoras em modo rotativo ──
  if (escala.diurno_modo === 'rotativo') {
    if (!escala.diurno_cuidadoras || escala.diurno_cuidadoras.length === 0) {
      erros.push(criarErro('ESC022', { turno: 'diurno' }));
    }
  }
  if (escala.noturno_modo === 'rotativo') {
    if (!escala.noturno_cuidadoras || escala.noturno_cuidadoras.length === 0) {
      erros.push(criarErro('ESC022', { turno: 'noturno' }));
    }
  }

  // ── BUG-E2E-011 (CORREÇÃO 12, 18/08/2026): Rotativo com só 1 profissional ──
  // Aviso, não erro — não contradiz BR-009 (mínimo permitido continua 1;
  // esta correção nunca torna a configuração inválida/não-salvável). Ver
  // comentário completo em ESC026 (errorCodes.js).
  if (escala.diurno_modo === 'rotativo' && (escala.diurno_cuidadoras || []).length === 1) {
    avisos.push(criarAviso('ESC026', {
      turno: 'diurno',
      descricao: 'O turno diurno está em modo "Rotativo 12x36" mas tem apenas 1 profissional na lista de rodízio — não há alternância real entre profissionais.',
    }));
  }
  if (escala.noturno_modo === 'rotativo' && (escala.noturno_cuidadoras || []).length === 1) {
    avisos.push(criarAviso('ESC026', {
      turno: 'noturno',
      descricao: 'O turno noturno está em modo "Rotativo 12x36" mas tem apenas 1 profissional na lista de rodízio — não há alternância real entre profissionais.',
    }));
  }

  // ── B005: Alerta não-bloqueante de sobrecarga quando 1 profissional cobre 24x24 contínuo ──
  if (escala.diurno_modo === '24x24' && (escala.diurno_cuidadoras || []).length === 1) {
    avisos.push(criarAviso('ESC027', {
      turno: '24x24',
      cuidadora_id: escala.diurno_cuidadoras[0],
    }));
  } else if (escala.diurno_modo === 'fixo' && escala.noturno_modo === 'fixo') {
    const idsD = Object.values(escala.diurno_mapa || {}).filter(Boolean);
    const idsN = Object.values(escala.noturno_mapa || {}).filter(Boolean);
    const uniq = new Set([...idsD, ...idsN]);
    if (uniq.size === 1 && idsD.length >= 5 && idsN.length >= 5) {
      avisos.push(criarAviso('ESC027', {
        turno: '24h_fixo',
        cuidadora_id: [...uniq][0],
      }));
    }
  }

  // ── Cuidadoras existentes ──
  const todosIds = new Set([
    ...(escala.diurno_cuidadoras || []),
    ...(escala.noturno_cuidadoras || []),
    ...Object.values(escala.diurno_mapa || {}).filter(Boolean),
    ...Object.values(escala.noturno_mapa || {}).filter(Boolean),
  ]);

  for (const id of todosIds) {
    if (!id) continue;
    const cuidadora = cuidadorasMap[id];
    if (!cuidadora) {
      erros.push(criarErro('ESC021', { cuidadora_id: id }));
    } else if (cuidadora.status && cuidadora.status !== 'ativo') {
      avisos.push(criarAviso('ESC006', {
        cuidadora_id:   id,
        cuidadora_nome: cuidadora.nome,
        status:         cuidadora.status,
      }));
    }
  }

  const resultado = { valido: erros.length === 0, erros, avisos };
  logValidacao('validarEscalaPadrao', resultado, { paciente_id: escala?.paciente_id });
  return resultado;
}

// ═════════════════════════════════════════════════════════════════════════════
// 6. VALIDAR PACIENTE PARA GERAÇÃO
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Gate de validação obrigatório antes de qualquer geração de atendimentos.
 * Deve ser chamado pelas 3 funções de geração em useGerarEscala.js.
 *
 * @param {object}      paciente         - Registro do paciente
 * @param {object|null} escala           - Escala padrão (null para geração por alocações/plano)
 * @param {object}      [cuidadorasMap={}]
 * @returns {{ valido: boolean, erros: object[], avisos: object[] }}
 */
export function validarPacienteParaGeracao(paciente, escala, cuidadorasMap = {}) {
  const erros  = [];
  const avisos = [];

  if (!paciente) {
    erros.push(criarErro('ESC019', { descricao: 'Paciente não encontrado.' }));
    return { valido: false, erros, avisos };
  }

  const ctx = { paciente_id: paciente.id, paciente_nome: paciente.nome };

  // ── Verificar exceção/suspensão ──
  const excecao = verificarExcecaoPaciente(paciente);
  if (excecao.suspenso) {
    erros.push(criarErro('ESC023', { motivo: excecao.motivo, tipo: excecao.tipo }));
  }

  // ── Tipo de atendimento ──
  const temConfiguracao =
    paciente.tipo_atendimento ||
    paciente.escala_personalizada;

  if (!temConfiguracao) {
    erros.push(criarErro('ESC019'));
  }

  // ── Escala Padrão (somente quando necessária para o modo de geração) ──
  if (escala !== undefined) {
    // escala === null significa que o chamador espera escala e não encontrou
    if (escala === null) {
      erros.push(criarErro('ESC020'));
    } else {
      // Delegar validação da escala — absorve erros estruturados
      const valEscala = validarEscalaPadrao(escala, cuidadorasMap);
      erros.push(...valEscala.erros);
      avisos.push(...valEscala.avisos);
    }
  }

  const resultado = { valido: erros.length === 0, erros, avisos };
  logValidacao('validarPacienteParaGeracao', resultado, ctx);
  return resultado;
}

// ═════════════════════════════════════════════════════════════════════════════
// 7. VALIDAR PERÍODO DE GERAÇÃO
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Valida o período de geração antes de iniciar o loop de datas.
 *
 * @param {string} startDate - 'YYYY-MM-DD'
 * @param {string} endDate   - 'YYYY-MM-DD'
 * @returns {{ valido: boolean, erros: object[], avisos: object[] }}
 */
export function validarPeriodoGeracao(startDate, endDate) {
  const erros  = [];
  const avisos = [];

  if (!startDate || !endDate) {
    erros.push(criarErro('ESC024', { descricao: 'Data de início e fim são obrigatórias.' }));
    return { valido: false, erros, avisos };
  }

  if (startDate > endDate) {
    erros.push(criarErro('ESC024', { inicio: startDate, fim: endDate }));
  }

  const diffMs   = new Date(endDate + 'T00:00:00') - new Date(startDate + 'T00:00:00');
  const diffDias = Math.round(diffMs / 86400000);

  // M5 — BR-006: período máximo via BRE
  const brPeriodo = bre.avaliar('BR-006', { diff_dias: diffDias }, 'EscalaEngine');
  if (!brPeriodo.permitido) {
    avisos.push(criarAviso('ESC025', {
      dias:    diffDias,
      maximo:  MAX_DIAS_GERACAO,
      sugestao: brPeriodo.motivo || `Período de ${diffDias} dias. Considere gerar em partes menores.`,
    }));
  } else if (diffDias > MAX_DIAS_GERACAO) {
    avisos.push(criarAviso('ESC025', {
      dias:    diffDias,
      maximo:  MAX_DIAS_GERACAO,
      sugestao: `Período de ${diffDias} dias. Considere gerar em partes menores.`,
    }));
  }

  const resultado = { valido: erros.length === 0, erros, avisos };
  logValidacao('validarPeriodoGeracao', resultado, { startDate, endDate, diffDias });
  return resultado;
}

// ═════════════════════════════════════════════════════════════════════════════
// 8. VERIFICAR EXCEÇÃO DO PACIENTE
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Verifica se um paciente está em estado de exceção que suspende a escala.
 * Arquitetura de exceções: dados presentes, UI na Sprint M2.
 *
 * @param {object} paciente
 * @returns {{ suspenso: boolean, tipo: string|null, motivo: string|null }}
 */
export function verificarExcecaoPaciente(paciente) {
  if (!paciente) return { suspenso: false, tipo: null, motivo: null };

  // Campos de exceção (sem UI ainda — reconhecidos pelo engine)
  if (paciente.excecao_tipo && paciente.excecao_ativa) {
    const tipo   = paciente.excecao_tipo;
    const motivo = paciente.excecao_motivo || tipo;

    // M5 — BR-011: exceções suspensivas via BRE
    const brExcecao = bre.avaliar('BR-011', {
      excecao_ativa: paciente.excecao_ativa,
      excecao_tipo:  tipo,
      excecao_motivo: motivo,
    }, 'EscalaEngine');

    return {
      suspenso: !brExcecao.permitido,
      tipo,
      motivo: brExcecao.motivo || motivo,
    };
  }

  // M5 — BR-012: status inativo via BRE
  if (paciente.status && paciente.status !== 'ativo') {
    const brStatus = bre.avaliar('BR-012', { status: paciente.status }, 'EscalaEngine');
    return {
      suspenso: !brStatus.permitido,
      tipo:    'status_inativo',
      motivo:  brStatus.motivo || `Status: ${paciente.status}`,
    };
  }

  return { suspenso: false, tipo: null, motivo: null };
}
