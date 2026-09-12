/**
 * coverageEngine/availability.js
 *
 * Motor de disponibilidade de profissionais.
 *
 * Centraliza TODA a lógica de verificação de disponibilidade:
 *   - Status cadastral (disponível / parcial / indisponível)
 *   - Conflito de alocação (já escalada em outro paciente na data/turno)
 *   - Sobreposição de escalas padrão (dias em comum)
 *   - Férias e afastamentos (quando implementados no banco)
 *   - Estado operacional do paciente (via OSE)
 *   - Folga configurada na grade do paciente
 *
 * Antes: COV-003 (useGerarEscala), COV-004 (EscalaPadraoModal), COV-011 (stubs validator).
 *
 * Sprint F2 — Coverage Engine
 */

import { resultadoSucesso, resultadoErro, COVERAGE_WARNINGS } from './errorCodes.js';
import { logDebug, logAviso } from './logger.js';

// ── Constantes ────────────────────────────────────────────────────────────────

/** Turno para índice de slot no dia. */
const TURNO_SLOT = { diurno: 0, noturno: 1 };

// ── API pública ───────────────────────────────────────────────────────────────

/**
 * Verifica se uma cuidadora está disponível para um plantão específico.
 *
 * @param {object} params
 * @param {object} params.cuidadora     — registro completo da cuidadora
 * @param {string} params.data          — 'YYYY-MM-DD'
 * @param {string} params.turno         — 'diurno' | 'noturno'
 * @param {object[]} params.atendExistentes — atendimentos do período (campos: data, cuidadora_diurno_id, cuidadora_noturno_id)
 * @returns {{ ok: boolean, dados: object, avisos: string[] } | { ok: false, erro: object }}
 */
export function verificarDisponibilidade({ cuidadora, data, turno, atendExistentes = [] }) {
  if (!cuidadora?.id) return resultadoErro('CVE003', 'cuidadora.id ausente');
  if (!data)          return resultadoErro('CVE001', 'data ausente');
  if (!turno)         return resultadoErro('CVE001', 'turno ausente');

  const avisos = [];

  // 1. Status cadastral
  if (cuidadora.status !== 'ativo' && cuidadora.status !== 'Ativo') {
    return resultadoErro('CVE011', `status=${cuidadora.status}`);
  }

  // 2. Disponibilidade do cadastro (estática)
  const disp = cuidadora.disponibilidade || 'disponivel';
  if (disp === 'indisponivel') {
    return resultadoErro('CVE010', 'disponibilidade=indisponivel no cadastro');
  }
  if (disp === 'parcial') {
    avisos.push(COVERAGE_WARNINGS.CVW001.codigo);
    logAviso('verificarDisponibilidade', { profissional: cuidadora.nome || cuidadora.id, detalhe: 'parcial' });
  }

  // 3. Conflito de alocação — verifica atendimentos existentes no período
  const conflito = _verificarConflitoAlocacao(cuidadora.id, data, turno, atendExistentes);
  if (!conflito.ok) return conflito;

  // 4. Férias / afastamento (stub — CVW004/CVW005 quando não há dados)
  const statusFerias = _verificarFeriasAfastamento(cuidadora.id, data);
  if (!statusFerias.ok) return statusFerias;
  if (statusFerias.avisos?.length) avisos.push(...statusFerias.avisos);

  logDebug('verificarDisponibilidade', {
    profissional: cuidadora.nome || cuidadora.id,
    data,
    turno,
    resultado: 'disponivel',
  });

  return resultadoSucesso({
    disponivel: true,
    cuidadoraId: cuidadora.id,
    data,
    turno,
    disp,
  }, avisos);
}

/**
 * Retorna o conjunto de IDs de cuidadoras indisponíveis para um paciente,
 * considerando as escalas padrão de outros pacientes nos mesmos dias.
 * (COV-004: antes estava inline em EscalaPadraoModal.jsx)
 *
 * @param {object} params
 * @param {object} params.paciente             — paciente atual
 * @param {object[]} params.escalasPadrao      — todas as escalas_padrao (expand: paciente_id)
 * @param {Set<string>} params.diasDoPaciente  — dias da semana do paciente atual ['seg','ter',...]
 * @param {Function} params.getConfiguracaoModalidade — importada de modalidadeAtendimento
 * @returns {Set<string>} — conjunto de IDs indisponíveis
 */
export function calcularIndisponivelsPorEscalas({
  paciente,
  escalasPadrao,
  diasDoPaciente,
  getConfiguracaoModalidade,
}) {
  const indisponiveis = new Set();

  (escalasPadrao || []).forEach(e => {
    if (e.paciente_id === paciente.id) return; // ignora o próprio paciente

    const outroPaciente = e.expand?.paciente_id;
    if (!outroPaciente) return;

    const modalidade = outroPaciente.tipo_atendimento;
    const { dias: diasOutro } = getConfiguracaoModalidade({ ...outroPaciente, tipo_atendimento: modalidade });

    // Sobreposição de dias
    const temSobreposicao = diasOutro.length === 0 || diasOutro.some(d => diasDoPaciente.has(d));
    if (!temSobreposicao) return;

    (e.diurno_cuidadoras   || []).forEach(id => indisponiveis.add(id));
    (e.noturno_cuidadoras  || []).forEach(id => indisponiveis.add(id));
    Object.values(e.diurno_mapa  || {}).forEach(id => { if (id) indisponiveis.add(id); });
    Object.values(e.noturno_mapa || {}).forEach(id => { if (id) indisponiveis.add(id); });
  });

  logDebug('calcularIndisponivelsPorEscalas', {
    paciente: paciente.nome || paciente.id,
    resultado: `${indisponiveis.size} indisponíveis`,
  });

  return indisponiveis;
}

/**
 * Constrói um mapa de cuidadoras já alocadas por data no período.
 * Usado para verificar conflitos durante a geração de escala.
 * (COV-003: antes estava inline em useGerarEscala.js)
 *
 * BUGFIX-005 (BUG-E2E-017, 2026-08-18): a versão anterior agregava
 * `cuidadora_diurno_id` e `cuidadora_noturno_id` no MESMO Set por data —
 * ou seja, uma cuidadora já alocada de NOTURNO para outro paciente também
 * bloqueava, no pré-check do cliente, uma nova alocação de DIURNO para essa
 * mesma cuidadora na mesma data, mesmo sem nenhum conflito real. Isso viola
 * o invariante oficialmente certificado INV-E01 ("a mesma cuidadora NÃO
 * pode ocupar o MESMO TURNO em pacientes diferentes na mesma data" —
 * docs/golive/historico/E2E_CERTIFICATION_STANDARD.md), que é exatamente a
 * regra já implementada corretamente (por campo/turno, separadamente) no
 * hook de bloqueio real `pb_hooks/bloqueio-conflito-escala.pb.js`. A
 * divergência entre as duas camadas fazia o pré-check do cliente descartar
 * (como "conflito") dias legítimos sempre que a cuidadora reaproveitada já
 * tinha QUALQUER alocação prévia (em qualquer turno) nas datas do novo
 * período — em casos onde essa cuidadora já cobria boa parte/todo o
 * período (comum ao reaproveitar um profissional já ativo), a geração
 * inteira caía para 0 atendimentos, sintoma relatado como BUG-E2E-017.
 * Corrigido separando os Sets por turno.
 *
 * @param {object[]} atendimentos — campos: data, cuidadora_diurno_id, cuidadora_noturno_id
 * @returns {Map<string, {diurno: Set<string>, noturno: Set<string>}>} — { 'YYYY-MM-DD' → { diurno, noturno } }
 */
export function construirMapaAlocadas(atendimentos) {
  const mapa = new Map();

  (atendimentos || []).forEach(a => {
    if (!a.data) return;
    const dStr = a.data.substring(0, 10);
    if (!mapa.has(dStr)) mapa.set(dStr, { diurno: new Set(), noturno: new Set() });
    const entry = mapa.get(dStr);
    if (a.cuidadora_diurno_id)  entry.diurno.add(a.cuidadora_diurno_id);
    if (a.cuidadora_noturno_id) entry.noturno.add(a.cuidadora_noturno_id);
  });

  return mapa;
}

/**
 * Verifica se uma cuidadora tem conflito em um determinado dia a partir do mapa.
 * (COV-003 — substituição do bloco de conflitos em useGerarEscala.js)
 *
 * @param {string} cuidadoraId
 * @param {string} data            — 'YYYY-MM-DD'
 * @param {string} turno           — 'diurno' | 'noturno' | '24h'
 * @param {Map<string, Set<string>>} mapaAlocadas
 * @param {string} [cuidadoraParceira] — ID da cuidadora do outro turno (24h = mesma)
 * @returns {{ temConflito: boolean, mensagem: string | null }}
 */
export function verificarConflitoMapa(cuidadoraId, data, turno, mapaAlocadas, cuidadoraParceira = null) {
  if (!cuidadoraId) return { temConflito: false, mensagem: null };

  // BUGFIX-005 (BUG-E2E-017): `entry` agora é `{diurno, noturno}` — ver nota
  // em construirMapaAlocadas(). '24h' cobre os dois turnos do dia inteiro,
  // então continua conflitando se a cuidadora já está alocada em QUALQUER
  // um dos dois; 'diurno'/'noturno' agora só conflitam com o Set do MESMO
  // turno (INV-E01), nunca mais com o turno oposto.
  const entry = mapaAlocadas.get(data) || { diurno: new Set(), noturno: new Set() };

  if (turno === '24h') {
    if (entry.diurno.has(cuidadoraId) || entry.noturno.has(cuidadoraId)) {
      return { temConflito: true, mensagem: `${data}: cuidadora já alocada (24h)` };
    }
  } else {
    const setDoTurno = turno === 'noturno' ? entry.noturno : entry.diurno;
    // Não considera conflito se a cuidadora é a mesma nos dois turnos (24h split)
    if (cuidadoraId !== cuidadoraParceira && setDoTurno.has(cuidadoraId)) {
      return { temConflito: true, mensagem: `${data}: cuidadora já alocada (${turno})` };
    }
  }

  return { temConflito: false, mensagem: null };
}

// ── Funções privadas ──────────────────────────────────────────────────────────

function _verificarConflitoAlocacao(cuidadoraId, data, turno, atendExistentes) {
  const campo = turno === 'noturno' ? 'cuidadora_noturno_id' : 'cuidadora_diurno_id';

  for (const a of atendExistentes) {
    if (!a.data) continue;
    // ADR-LIFECYCLE-001 (ETAPA 8): um atendimento cancelado libera a agenda
    // da cuidadora — sem esta checagem, um atendimento já cancelado (ex.:
    // por Alta/Óbito/Cancelamento de Contrato do paciente original)
    // continuava bloqueando a cuidadora para novas coberturas na mesma
    // data/turno, mesmo já não sendo mais um compromisso real.
    if (a.estado === 'cancelado') continue;
    const dStr = a.data.substring(0, 10);
    if (dStr !== data) continue;
    if (a[campo] === cuidadoraId) {
      return resultadoErro('CVE012', `${data} ${turno}: já alocada em outro paciente`);
    }
  }

  return resultadoSucesso(null);
}

function _verificarFeriasAfastamento(cuidadoraId, data) {
  // Sprint F2: stubs — coleções de férias/afastamento ainda não existem no banco.
  // CVW004/CVW005 documentam a lacuna sem bloquear a operação.
  logDebug('_verificarFeriasAfastamento', {
    profissional: cuidadoraId,
    data,
    detalhe: 'stub — coleções de férias/afastamento não implementadas (CVW004/CVW005)',
  });
  return resultadoSucesso(null, [COVERAGE_WARNINGS.CVW004.codigo, COVERAGE_WARNINGS.CVW005.codigo]);
}
