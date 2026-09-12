/**
 * eventosAssistenciaisService.js — PA-3.2
 *
 * Service para as coleções:
 *   - eventos_assistenciais    (prescrições)
 *   - agenda_eventos_assistenciais (sessões agendadas)
 *
 * Cadeia: Plano Assistencial → Evento Assistencial → Agenda → Financeiro
 */

import pb from '@/lib/pocketbaseClient';

// ── Coleções ──────────────────────────────────────────────────────────────────
const COL_EVENTOS = 'eventos_assistenciais';
const COL_AGENDA  = 'agenda_eventos_assistenciais';

// ── Enums: Tipos de Evento ────────────────────────────────────────────────────
export const TIPO_EVENTO = {
  supervisao_enfermagem: 'Supervisão de Enfermagem',
  fisioterapia:          'Fisioterapia',
  nutricao:              'Nutrição',
  fonoaudiologia:        'Fonoaudiologia',
  psicologia:            'Psicologia',
  terapia_ocupacional:   'Terapia Ocupacional',
};

export const TIPO_EVENTO_ICON = {
  supervisao_enfermagem: 'Stethoscope',
  fisioterapia:          'Activity',
  nutricao:              'Apple',
  fonoaudiologia:        'Mic2',
  psicologia:            'Brain',
  terapia_ocupacional:   'Hand',
};

export const TIPO_EVENTO_COLOR = {
  supervisao_enfermagem: { bg: '#EFF6FF', text: '#1D4ED8', border: '#BFDBFE' },
  fisioterapia:          { bg: '#F0FDF4', text: '#15803D', border: '#BBF7D0' },
  nutricao:              { bg: '#FFF7ED', text: '#C2410C', border: '#FED7AA' },
  fonoaudiologia:        { bg: '#FDF4FF', text: '#7E22CE', border: '#E9D5FF' },
  psicologia:            { bg: '#FFF1F2', text: '#BE123C', border: '#FECDD3' },
  terapia_ocupacional:   { bg: '#F0FDFA', text: '#0F766E', border: '#99F6E4' },
};

// ── Enums: Status de Evento ───────────────────────────────────────────────────
export const STATUS_EVENTO = {
  ativo:     'Ativo',
  suspenso:  'Suspenso',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
};

export const STATUS_EVENTO_COLOR = {
  ativo:     'bg-emerald-100 text-emerald-800 border-emerald-200',
  suspenso:  'bg-amber-100 text-amber-800 border-amber-200',
  concluido: 'bg-blue-100 text-blue-800 border-blue-200',
  cancelado: 'bg-gray-100 text-gray-600 border-gray-200',
};

// ── Enums: Frequência ─────────────────────────────────────────────────────────
export const FREQUENCIA_PERIODO = {
  semana:    'por semana',
  quinzena:  'por quinzena',
  mes:       'por mês',
};

// ── Enums: Status de Sessão (Agenda) ─────────────────────────────────────────
export const STATUS_SESSAO = {
  agendado:          'Agendado',
  realizado:         'Realizado',
  cancelado:         'Cancelado',
  falta_profissional:'Falta do Profissional',
  falta_paciente:    'Falta do Paciente',
};

export const STATUS_SESSAO_COLOR = {
  agendado:          'bg-blue-100 text-blue-800 border-blue-200',
  realizado:         'bg-emerald-100 text-emerald-800 border-emerald-200',
  cancelado:         'bg-gray-100 text-gray-600 border-gray-200',
  falta_profissional:'bg-orange-100 text-orange-800 border-orange-200',
  falta_paciente:    'bg-red-100 text-red-800 border-red-200',
};

// ── Helpers ───────────────────────────────────────────────────────────────────
export const formatFrequencia = (qtd, periodo) => {
  if (!qtd && !periodo) return '—';
  const label = FREQUENCIA_PERIODO[periodo] || periodo || '';
  return qtd ? `${qtd}x ${label}` : label;
};

// ── CRUD: Eventos Assistenciais ───────────────────────────────────────────────

/**
 * Busca eventos com expand de paciente e plano.
 */
export const fetchEventos = async ({
  pacienteId = '',
  planoId    = '',
  tipo       = '',
  status     = '',
  page       = 1,
  perPage    = 50,
} = {}) => {
  const filters = [];
  if (pacienteId && pacienteId !== 'todos') filters.push(`paciente_id = "${pacienteId}"`);
  if (planoId    && planoId    !== 'todos') filters.push(`plano_id = "${planoId}"`);
  if (tipo       && tipo       !== 'todos') filters.push(`tipo = "${tipo}"`);
  if (status     && status     !== 'todos') filters.push(`status = "${status}"`);

  return pb.collection(COL_EVENTOS).getList(page, perPage, {
    filter:  filters.join(' && ') || undefined,
    expand:  'paciente_id,contrato_id,plano_id',
    sort:    '-created',
    $autoCancel: false,
  });
};

/**
 * Busca um evento por ID com expand completo.
 */
export const fetchEventoPorId = async (id) =>
  pb.collection(COL_EVENTOS).getOne(id, {
    expand: 'paciente_id,contrato_id,plano_id',
    $autoCancel: false,
  });

/**
 * Cria um novo evento assistencial.
 */
export const criarEvento = async (data) =>
  pb.collection(COL_EVENTOS).create({
    ...data,
    status: data.status || 'ativo',
  }, { $autoCancel: false });

/**
 * Atualiza um evento existente.
 */
export const atualizarEvento = async (id, data) =>
  pb.collection(COL_EVENTOS).update(id, data, { $autoCancel: false });

/**
 * Suspende um evento (não exclui).
 */
export const suspenderEvento = async (id) =>
  pb.collection(COL_EVENTOS).update(id, { status: 'suspenso' }, { $autoCancel: false });

/**
 * Reativa um evento suspenso.
 */
export const reativarEvento = async (id) =>
  pb.collection(COL_EVENTOS).update(id, { status: 'ativo' }, { $autoCancel: false });

/**
 * Conclui um evento.
 */
export const concluirEvento = async (id) =>
  pb.collection(COL_EVENTOS).update(id, {
    status: 'concluido',
    data_fim: new Date().toISOString().slice(0, 10),
  }, { $autoCancel: false });

/**
 * Exclui um evento (e suas sessões via cascadeDelete).
 */
export const deletarEvento = async (id) =>
  pb.collection(COL_EVENTOS).delete(id, { $autoCancel: false });

/**
 * Conta eventos ativos por paciente.
 */
export const contarEventosPorPaciente = async (pacienteId) => {
  try {
    const result = await pb.collection(COL_EVENTOS).getList(1, 1, {
      filter: `paciente_id = "${pacienteId}" && status = "ativo"`,
      $autoCancel: false,
    });
    return result.totalItems;
  } catch {
    return 0;
  }
};

// ── CRUD: Agenda de Eventos ───────────────────────────────────────────────────

/**
 * Busca sessões com expand de evento e paciente.
 */
export const fetchSessoes = async ({
  eventoId   = '',
  pacienteId = '',
  status     = '',
  dataInicio = '',
  dataFim    = '',
  page       = 1,
  perPage    = 50,
} = {}) => {
  const filters = [];
  if (eventoId   && eventoId   !== 'todos') filters.push(`evento_id = "${eventoId}"`);
  if (pacienteId && pacienteId !== 'todos') filters.push(`paciente_id = "${pacienteId}"`);
  if (status     && status     !== 'todos') filters.push(`status = "${status}"`);
  if (dataInicio) filters.push(`data_hora >= "${dataInicio} 00:00:00"`);
  if (dataFim)    filters.push(`data_hora <= "${dataFim} 23:59:59"`);

  return pb.collection(COL_AGENDA).getList(page, perPage, {
    filter:  filters.join(' && ') || undefined,
    expand:  'evento_id,paciente_id',
    sort:    '-data_hora',
    $autoCancel: false,
  });
};

/**
 * Busca uma sessão por ID.
 */
export const fetchSessaoPorId = async (id) =>
  pb.collection(COL_AGENDA).getOne(id, {
    expand: 'evento_id,paciente_id',
    $autoCancel: false,
  });

/**
 * Agendamento de uma nova sessão.
 * Puxa valor_cobrado do evento se não informado.
 */
export const agendarSessao = async (data) => {
  const payload = {
    ...data,
    status: 'agendado',
  };
  // Se não veio valor_cobrado, tenta puxar do evento
  if (!payload.valor_cobrado && data.evento_id) {
    try {
      const ev = await pb.collection(COL_EVENTOS).getOne(data.evento_id, { $autoCancel: false });
      payload.valor_cobrado = ev.valor_sessao ?? 0;
      if (!payload.paciente_id) payload.paciente_id = ev.paciente_id;
    } catch { /* ignora */ }
  }
  return pb.collection(COL_AGENDA).create(payload, { $autoCancel: false });
};

/**
 * Atualiza uma sessão.
 */
export const atualizarSessao = async (id, data) =>
  pb.collection(COL_AGENDA).update(id, data, { $autoCancel: false });

/**
 * Marca sessão como realizada.
 */
export const realizarSessao = async (id, observacoes = '') =>
  pb.collection(COL_AGENDA).update(id, {
    status: 'realizado',
    data_realizacao: new Date().toISOString().slice(0, 10),
    observacoes: observacoes || undefined,
  }, { $autoCancel: false });

/**
 * Cancela uma sessão.
 */
export const cancelarSessao = async (id, motivo = '') =>
  pb.collection(COL_AGENDA).update(id, {
    status: 'cancelado',
    observacoes: motivo || undefined,
  }, { $autoCancel: false });

/**
 * Registra falta.
 */
export const registrarFalta = async (id, tipo = 'falta_paciente', observacoes = '') =>
  pb.collection(COL_AGENDA).update(id, {
    status: tipo, // 'falta_paciente' | 'falta_profissional'
    observacoes: observacoes || undefined,
  }, { $autoCancel: false });

/**
 * Exclui uma sessão.
 */
export const deletarSessao = async (id) =>
  pb.collection(COL_AGENDA).delete(id, { $autoCancel: false });

/**
 * Conta sessões por status de um evento.
 */
export const contarSessoesPorEvento = async (eventoId) => {
  try {
    const [agendadas, realizadas, canceladas] = await Promise.all([
      pb.collection(COL_AGENDA).getList(1, 1, { filter: `evento_id = "${eventoId}" && status = "agendado"`,  $autoCancel: false }),
      pb.collection(COL_AGENDA).getList(1, 1, { filter: `evento_id = "${eventoId}" && status = "realizado"`, $autoCancel: false }),
      pb.collection(COL_AGENDA).getList(1, 1, { filter: `evento_id = "${eventoId}" && (status = "cancelado" || status = "falta_profissional" || status = "falta_paciente")`, $autoCancel: false }),
    ]);
    return {
      agendadas:  agendadas.totalItems,
      realizadas: realizadas.totalItems,
      canceladas: canceladas.totalItems,
      total: agendadas.totalItems + realizadas.totalItems + canceladas.totalItems,
    };
  } catch {
    return { agendadas: 0, realizadas: 0, canceladas: 0, total: 0 };
  }
};
