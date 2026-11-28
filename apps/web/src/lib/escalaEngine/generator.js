/**
 * escalaEngine/generator.js
 *
 * Gerador de grade semanal e grade por período.
 *
 * A saída principal é compatível com o formato já esperado por toda a base de
 * código: { seg: ['diurno'], ter: ['diurno'], ... } — exatamente o mesmo que
 * `gradeFallbackPorModalidade()` e `lerGradeSemanal()` retornam.
 *
 * Isso garante que qualquer componente que já usava essas funções continua
 * funcionando sem modificação ao adotar o EscalaEngine.
 *
 * Sprint M1 — Motor de Escalas Configurável
 */

import { resolverTipoAtendimento } from './resolver';
import { verificarExcecaoPaciente } from './validator';
// TASK-FIN-023 (consolidação de fórmula): reusa a MESMA função oficial de
// faturamento já usada por Workflow/AtendimentoFormModal — elimina a fórmula
// simplificada que lia `paciente.valor_plantao_diurno/noturno` diretamente
// sem passar pela regra única (mensal/quinzenal/semanal/por_plantao/por_hora/
// fallback) nem pelo arredondamento final. Import circular com escalaShared.js
// (que importa `gerarGradeSemanal` deste arquivo) é seguro aqui: ambos os usos
// cruzados só ocorrem dentro de corpos de função, nunca no escopo do módulo.
import { faturamentoDiarioPaciente, ehFaturamentoFixoPorPeriodo, faturamentoFixoNoPeriodo } from '../escalaShared';

const WEEKDAY_KEYS = ['dom','seg','ter','qua','qui','sex','sab'];

function _normalizarDatasAvulsas(paciente, escala) {
  const raw = escala?.datas_avulsas || paciente?.datas_avulsas;
  if (!raw) return null;
  const arr = Array.isArray(raw) ? raw : (() => { try { return JSON.parse(raw); } catch { return []; } })();
  return new Set(arr.map(d => String(d).slice(0, 10)).filter(Boolean));
}

function _devePularDiaRegime({ paciente, escala, dataStr, current, anchorStart, datasAvulsasSet }) {
  const codigo = paciente?.tipo_atendimento || '';
  if (codigo === 'avulsos') {
    return !datasAvulsasSet || !datasAvulsasSet.has(dataStr);
  }
  if ((codigo === '12x36_diurno' || codigo === '12x36_noturno' || escala?.alternar_dias_12x36) && !_lerGradePersonalizada(paciente)) {
    const diffDays = Math.round((current.getTime() - anchorStart.getTime()) / 86_400_000);
    return (diffDays % 2) !== 0;
  }
  return false;
}

function _reconciliarFaturamentoFixoPayloads(payloads, paciente, startDate, endDate, margemBruta) {
  if (!payloads.length || !ehFaturamentoFixoPorPeriodo(paciente)) return;
  const porMes = new Map();
  payloads.forEach(p => {
    const mes = String(p.data).slice(0, 7);
    if (!porMes.has(mes)) porMes.set(mes, []);
    porMes.get(mes).push(p);
  });

  for (const [mes, grupo] of porMes.entries()) {
    const [anoStr, mesStr] = mes.split('-');
    const ultimoDiaMes = new Date(Number(anoStr), Number(mesStr), 0).getDate();
    const mesInicio = `${mes}-01`;
    const mesFim = `${mes}-${String(ultimoDiaMes).padStart(2, '0')}`;
    const pIni = startDate > mesInicio ? startDate : mesInicio;
    const pFim = endDate < mesFim ? endDate : mesFim;
    const alvo = faturamentoFixoNoPeriodo(paciente, pIni, pFim);
    if (alvo == null || alvo <= 0) continue;

    const totalCent = Math.round(alvo * 100);
    const n = grupo.length;
    const baseCent = Math.trunc(totalCent / n);
    const resto = totalCent - baseCent * n;
    grupo.forEach((p, idx) => {
      const novoFat = (baseCent + (idx < resto ? 1 : 0)) / 100;
      p.faturamento = novoFat;
      if (typeof margemBruta === 'function') {
        p.lucro = Math.round((margemBruta(novoFat, p.custo_total || 0)?.valor ?? 0) * 100) / 100;
      } else {
        p.lucro = Math.round((novoFat - (p.custo_total || 0)) * 100) / 100;
      }
    });
  }
}

// ── Tipos de modo 24x24 ───────────────────────────────────────────────────────
// O modo 24x24 usa um slot "diurno" para representar cobertura de 24h por uma
// única cuidadora. Único código oficial que ativa esse comportamento no gerador.
const TIPOS_24x24 = new Set(['24_horas']);

/**
 * Gera a grade semanal de um paciente usando a configuração do banco.
 *
 * PRIORIDADE:
 *  1. Grade personalizada (campo escala_personalizada do paciente) — maior prioridade
 *  2. Config do banco (tipos_atendimento → dias_semana + turnos_ids)
 *  3. Catálogo estático de referência (resolvido pelo Resolver automaticamente)
 *
 * @param {object} paciente - Registro do paciente
 * @returns {Promise<GradeResult>}
 *
 * @typedef {{
 *   grade:   { [dia: string]: string[] },  // ex: { seg: ['diurno'], ter: ['noturno'] }
 *   fonte:   'personalizada' | 'banco' | 'catalogo_estatico' | 'vazio',
 *   codigo:  string | null,
 *   config:  object | null,
 *   is24x24: boolean,
 * }} GradeResult
 */
export async function gerarGradeSemanal(paciente) {
  // 1. Verificar exceção/suspensão
  const exc = verificarExcecaoPaciente(paciente);
  if (exc.suspenso) {
    return _gradeVazia('vazio', null, null, false);
  }

  // 2. Grade personalizada por dia (campo escala_personalizada)
  const gradePers = _lerGradePersonalizada(paciente);
  if (gradePers) {
    return { grade: gradePers, fonte: 'personalizada', codigo: null, config: null, is24x24: false };
  }

  // 3. Tipo de atendimento (campo oficial único) → banco ou catálogo estático
  const codigo = paciente?.tipo_atendimento || '';
  if (!codigo) return _gradeVazia('vazio', null, null, false);

  // Personalizado com dias_semana_personalizado
  if (codigo === 'personalizado') {
    return _resolverPersonalizado(paciente);
  }

  const resolved = await resolverTipoAtendimento(codigo);
  if (!resolved || (!resolved.dias.length && !resolved.turnos.length)) {
    return _gradeVazia('vazio', codigo, resolved?.config ?? null, false);
  }

  const is24x24 = TIPOS_24x24.has(codigo);
  const grade = _construirGrade(resolved.dias, resolved.turnos);

  return { grade, fonte: resolved.fonte ?? 'banco', codigo, config: resolved.config, is24x24 };
}

/**
 * Gera a grade para um período de datas, retornando um Map de data → turnos[].
 * Leva em conta a grade semanal + exceções pontuais (arquitetura futura).
 *
 * @param {object}  paciente
 * @param {string}  startDate - 'YYYY-MM-DD'
 * @param {string}  endDate   - 'YYYY-MM-DD'
 * @returns {Promise<Map<string, string[]>>}  date → ['diurno'] | ['noturno'] | ['diurno','noturno'] | []
 */
export async function gerarGradePeriodo(paciente, startDate, endDate) {
  const { grade } = await gerarGradeSemanal(paciente);
  const resultado  = new Map();

  let d = new Date(`${startDate}T12:00:00Z`);
  const fim = new Date(`${endDate}T12:00:00Z`);

  while (d <= fim) {
    const diaStr  = d.toISOString().slice(0, 10);
    const weekday = WEEKDAY_KEYS[d.getUTCDay()];
    resultado.set(diaStr, grade[weekday] ?? []);
    d = new Date(d.getTime() + 86_400_000);
  }

  return resultado;
}

/**
 * Verifica se um paciente precisa de cobertura em uma data específica.
 *
 * @param {object} paciente
 * @param {string} dataStr - 'YYYY-MM-DD'
 * @returns {Promise<{ diurno: boolean, noturno: boolean, is24x24: boolean }>}
 */
export async function precisaCobertura(paciente, dataStr) {
  const { grade, is24x24 } = await gerarGradeSemanal(paciente);
  const weekday = WEEKDAY_KEYS[new Date(`${dataStr}T12:00:00Z`).getUTCDay()];
  const turnos  = grade[weekday] ?? [];

  return {
    diurno:  turnos.includes('diurno'),
    noturno: turnos.includes('noturno'),
    is24x24,
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function _construirGrade(dias, turnos) {
  const grade = {};
  WEEKDAY_KEYS.forEach(dia => {
    grade[dia] = dias.includes(dia) ? [...turnos] : [];
  });
  return grade;
}

function _gradeVazia(fonte, codigo, config, is24x24) {
  const grade = {};
  WEEKDAY_KEYS.forEach(dia => { grade[dia] = []; });
  return { grade, fonte, codigo, config, is24x24 };
}

function _resolverPersonalizado(paciente) {
  const dias   = paciente.dias_semana_personalizado || [];
  const turno  = paciente.turno_personalizado ? [paciente.turno_personalizado] : ['diurno'];
  const grade  = _construirGrade(dias, turno);
  return { grade, fonte: 'personalizada', codigo: 'personalizado', config: null, is24x24: false };
}

// ── Geração de payloads de atendimento ───────────────────────────────────────

/**
 * Gera a lista de payloads de atendimento para um período, sem gravar no banco.
 * A responsabilidade de persistir (PocketBase) fica no chamador (workflowExecutor).
 *
 * Extração da lógica de geração que estava em useGerarEscala.js (Sprint W1.1).
 *
 * @param {object} params
 * @param {object}           params.paciente         — registro do paciente
 * @param {object}           params.escala           — registro escala_padrao
 * @param {string}           params.startDate        — 'YYYY-MM-DD'
 * @param {string}           params.endDate          — 'YYYY-MM-DD'
 * @param {object}           params.cuidadorasMap    — Map<id, cuidadora>
 * @param {Array}            params.vinculos         — profissional_clientes[]
 * @param {Set<string>}      params.datasExistentes  — datas já gravadas
 * @param {Map}              params.mapaAlocadas     — Map<dateStr, {diurno:Set<id>, noturno:Set<id>}> (BUGFIX-005/BUG-E2E-017)
 * @param {function}         params.custoTurno       — (cuidId, turno) → number
 * @param {function}         params.faturamentoDiario— (paciente, date, cfg) → number
 * @param {function}         params.margemBruta      — (fat, custo) → { valor }
 * @param {function}         params.verificarConflito— (cId, dStr, t, mapa, outro) → { temConflito }
 * @param {function}         params.vincIdDe         — (cuidId) → string|null
 * @returns {{ payloads: object[], gerados: number, pulados: number, conflitos: string[], erros: string[] }}
 */
export function gerarPayloadsAtendimento({
  paciente,
  escala,
  startDate,
  endDate,
  cuidadorasMap,
  datasExistentes,
  mapaAlocadas,
  custoTurno,
  faturamentoDiario,
  margemBruta,
  verificarConflito,
  vincIdDe,
}) {
  const payloads   = [];
  let gerados      = 0;
  let pulados      = 0;
  const conflitos  = [];
  const erros      = [];

  let contadorDiurno  = 0;
  let contadorNoturno = 0;

  let current = new Date(startDate + 'T12:00:00');
  const anchorStart = new Date((escala?.data_inicio_12x36 || startDate).slice(0, 10) + 'T12:00:00');
  const datasAvulsasSet = _normalizarDatasAvulsas(paciente, escala);
  const fim   = new Date(endDate   + 'T12:00:00');

  // Mapa local de semana ISO → número (getISOWeek simplificado)
  const _isoWeek = (d) => {
    const tmp = new Date(d.getTime());
    tmp.setHours(0, 0, 0, 0);
    tmp.setDate(tmp.getDate() + 4 - (tmp.getDay() || 7));
    const yearStart = new Date(tmp.getFullYear(), 0, 1);
    return Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
  };

  while (current <= fim) {
    const weekday = WEEKDAY_KEYS[current.getDay()];
    const dataStr = current.toISOString().slice(0, 10);

    if (_devePularDiaRegime({ paciente, escala, dataStr, current, anchorStart, datasAvulsasSet })) {
      current = _addDay(current);
      continue;
    }

    // Grade deste dia específico
    const escalaGrade = escala || {};
    const isAvulsoDia = paciente?.tipo_atendimento === 'avulsos' && datasAvulsasSet?.has(dataStr);
    const isDiurnoHoje  = _verificarTurnoHoje(escalaGrade, weekday, 'diurno', isAvulsoDia);
    const isNoturnoHoje = _verificarTurnoHoje(escalaGrade, weekday, 'noturno', isAvulsoDia);

    if (!isDiurnoHoje && !isNoturnoHoje) {
      current = _addDay(current);
      continue;
    }

    if (datasExistentes.has(dataStr)) {
      pulados++;
      current = _addDay(current);
      continue;
    }

    const payload = {
      data:       current.toISOString(),
      semana:     _isoWeek(current),
      paciente_id: paciente.id,
      origem:     'escala',
      faturamento: 0,
      custo_total: 0,
      lucro:       0,
      // BUGFIX-016 (BUG-E2E-012): expectativa operacional EXPLÍCITA (PA-3.1.1,
      // migration 1781321034_008) — desde a criação do campo, nunca era
      // gravada por nenhum dos 3 geradores de atendimento (Escala Padrão,
      // Alocações, Por Plano). Sem ela, `classificarAtendimento`
      // (coverageEngine/validator.js) caía sempre no fallback de
      // `getGradeDoPaciente` (grade genérica da MODALIDADE, não desta escala
      // específica) — quando um turno era deliberadamente configurado como
      // "Sem escala neste turno" (`diurno_modo`/`noturno_modo === 'nenhum'`)
      // para um paciente cuja modalidade preveria esse turno de forma
      // genérica (ex.: "Apenas Finais de Semana" só-Diurno), o fallback
      // continuava esperando o turno noturno e classificava o atendimento
      // como "Sem cobertura" — mesmo sendo, na verdade, um turno fora do
      // escopo desta escala, nunca deveria ter sido esperado. `isDiurnoHoje`/
      // `isNoturnoHoje` (calculados via `_verificarTurnoHoje`, acima) JÁ SÃO
      // a fonte da verdade por turno/dia desta escala específica — gravar
      // aqui ativa o mecanismo de prioridade que `classificarAtendimento`
      // já implementava (PA-3.1.1: "flags explícitas > grade do paciente"),
      // sem alterar nenhuma regra de classificação existente.
      espera_diurno:  isDiurnoHoje,
      espera_noturno: isNoturnoHoje,
    };

    let custoTotal = 0;
    const cobre24hHoje = isDiurnoHoje && isNoturnoHoje;

    // === Modo 24x24 ===
    if (escalaGrade.diurno_modo === '24x24' && cobre24hHoje) {
      const lista = escalaGrade.diurno_cuidadoras || [];
      if (lista.length > 0) {
        const cuidadoraId = lista[contadorDiurno % lista.length];
        contadorDiurno++;
        payload.cuidadora_diurno_id  = cuidadoraId;
        payload.cuidadora_noturno_id = cuidadoraId;
        payload.tipo_diurno          = 'titular';
        payload.tipo_noturno         = 'titular';
        payload.vinculo_diurno_id    = vincIdDe(cuidadoraId);
        payload.vinculo_noturno_id   = vincIdDe(cuidadoraId);
        custoTotal += custoTurno(cuidadoraId, 'diurno') + custoTurno(cuidadoraId, 'noturno');
      }
    } else {
      // Turno diurno
      if (isDiurnoHoje) {
        let cuidadoraId = null;
        const diffDia12 = Math.round((current.getTime() - anchorStart.getTime()) / 86_400_000);
        const ehDiaImparComplementar = escalaGrade.modo_complementar_12x36 && (diffDia12 % 2 === 1);
        if (ehDiaImparComplementar) {
          cuidadoraId = (escalaGrade.diurno_mapa_par || {})[weekday] || (escalaGrade.diurno_cuidadoras || [])[1] || (escalaGrade.diurno_mapa || {})[weekday] || null;
        } else if (escalaGrade.diurno_modo === 'rotativo' && (escalaGrade.diurno_cuidadoras || []).length > 0) {
          cuidadoraId = escalaGrade.diurno_cuidadoras[contadorDiurno % escalaGrade.diurno_cuidadoras.length];
          contadorDiurno++;
        } else if (escalaGrade.diurno_modo === 'fixo') {
          cuidadoraId = (escalaGrade.diurno_mapa || {})[weekday]
            || (isAvulsoDia ? ((escalaGrade.diurno_cuidadoras || [])[0] || Object.values(escalaGrade.diurno_mapa || {}).find(Boolean)) : null);
        }
        if (cuidadoraId) {
          payload.cuidadora_diurno_id = cuidadoraId;
          payload.tipo_diurno         = 'titular';
          payload.vinculo_diurno_id   = vincIdDe(cuidadoraId);
          custoTotal += custoTurno(cuidadoraId, 'diurno');
        }
      }

      // Turno noturno
      if (isNoturnoHoje) {
        let cuidadoraId = null;
        const diffDia12 = Math.round((current.getTime() - anchorStart.getTime()) / 86_400_000);
        const ehDiaImparComplementar = escalaGrade.modo_complementar_12x36 && (diffDia12 % 2 === 1);
        if (ehDiaImparComplementar) {
          cuidadoraId = (escalaGrade.noturno_mapa_par || {})[weekday] || (escalaGrade.noturno_cuidadoras || [])[1] || (escalaGrade.noturno_mapa || {})[weekday] || null;
        } else if (escalaGrade.noturno_modo === 'rotativo' && (escalaGrade.noturno_cuidadoras || []).length > 0) {
          cuidadoraId = escalaGrade.noturno_cuidadoras[contadorNoturno % escalaGrade.noturno_cuidadoras.length];
          contadorNoturno++;
        } else if (escalaGrade.noturno_modo === 'fixo') {
          cuidadoraId = (escalaGrade.noturno_mapa || {})[weekday]
            || (isAvulsoDia ? ((escalaGrade.noturno_cuidadoras || [])[0] || Object.values(escalaGrade.noturno_mapa || {}).find(Boolean)) : null);
        }
        if (cuidadoraId) {
          payload.cuidadora_noturno_id = cuidadoraId;
          payload.tipo_noturno         = 'titular';
          payload.vinculo_noturno_id   = vincIdDe(cuidadoraId);
          custoTotal += custoTurno(cuidadoraId, 'noturno');
        }
      }
    }

    // Faturamento
    const temDiurno  = !!payload.cuidadora_diurno_id;
    const is24x24Fat = temDiurno && payload.cuidadora_diurno_id === payload.cuidadora_noturno_id;
    const temNoturno = !!payload.cuidadora_noturno_id && !is24x24Fat;
    const fat = faturamentoDiario(paciente, current, { temDiurno, temNoturno, is24x24: is24x24Fat });

    // BUG-E2E-016 (CORREÇÃO 09, 18/08/2026): quando a mesma cuidadora cobre
    // diurno E noturno no mesmo dia (atalho "Escala 24x24" — ramo acima — OU
    // coincidência de escala fixa apontando a mesma pessoa nos dois mapas),
    // os dois ramos acima somam `custoTurno(diurno) + custoTurno(noturno)`
    // sem saber que resolvem para a MESMA cuidadora — é um único plantão de
    // 24h, não dois pagamentos. `custoTurno`/`resolverCustoPlantao` caem no
    // mesmo `valor_plantao` do vínculo/cadastro quando não há valor_diurno/
    // valor_noturno específico, então a soma dobra o valor pago. Corrigido
    // reaproveitando `is24x24Fat` (já calculado acima para o faturamento) —
    // mesmo critério já usado em `persistirSubstituicao`
    // (workflowExecutor.js, BUGFIX-003): só soma o "outro turno" quando é
    // outra cuidadora.
    if (is24x24Fat) {
      custoTotal = custoTurno(payload.cuidadora_diurno_id, 'diurno');
    }

    custoTotal = Math.round(custoTotal * 100) / 100;
    payload.faturamento = fat;
    payload.custo_total = custoTotal;
    payload.lucro       = Math.round(margemBruta(fat, custoTotal).valor * 100) / 100;

    // Conflito
    const cuidDiurno  = payload.cuidadora_diurno_id;
    const cuidNoturno = payload.cuidadora_noturno_id;
    const conflitoLista = [];

    if (cuidDiurno && cuidDiurno === cuidNoturno) {
      const { temConflito } = verificarConflito(cuidDiurno, dataStr, '24h', mapaAlocadas);
      if (temConflito) conflitoLista.push(`${dataStr}: ${cuidadorasMap[cuidDiurno]?.nome || 'Profissional'} já alocada (24h)`);
    } else {
      if (cuidDiurno) {
        const { temConflito } = verificarConflito(cuidDiurno, dataStr, 'diurno', mapaAlocadas, cuidNoturno);
        if (temConflito) conflitoLista.push(`${dataStr}: ${cuidadorasMap[cuidDiurno]?.nome || 'Profissional'} já alocada (diurno)`);
      }
      if (cuidNoturno) {
        const { temConflito } = verificarConflito(cuidNoturno, dataStr, 'noturno', mapaAlocadas, cuidDiurno);
        if (temConflito) conflitoLista.push(`${dataStr}: ${cuidadorasMap[cuidNoturno]?.nome || 'Profissional'} já alocada (noturno)`);
      }
    }

    if (conflitoLista.length > 0) {
      conflitos.push(...conflitoLista);
      pulados++;
      current = _addDay(current);
      continue;
    }

    payloads.push(payload);
    gerados++;

    // Atualizar mapa em memória para próximas iterações
    // BUGFIX-005 (BUG-E2E-017): mapaAlocadas agora guarda {diurno, noturno}
    // separados por turno (ver coverageEngine/availability.js), em vez de um
    // único Set flat — mantém consistência do mapa em memória durante o
    // batch com a mesma granularidade por turno usada em verificarConflito.
    if (!mapaAlocadas.has(dataStr)) mapaAlocadas.set(dataStr, { diurno: new Set(), noturno: new Set() });
    if (cuidDiurno)  mapaAlocadas.get(dataStr).diurno.add(cuidDiurno);
    if (cuidNoturno) mapaAlocadas.get(dataStr).noturno.add(cuidNoturno);

    current = _addDay(current);
  }

  _reconciliarFaturamentoFixoPayloads(payloads, paciente, startDate, endDate);

  return { payloads, gerados, pulados, conflitos, erros };
}

function _addDay(d) {
  return new Date(d.getTime() + 86_400_000);
}

function _verificarTurnoHoje(escala, weekday, turno, isAvulsoDia = false) {
  // Verifica se há turno configurado para esse dia
  const modo = turno === 'diurno' ? escala.diurno_modo : escala.noturno_modo;
  if (!modo || modo === 'nenhum') return false;
  if (modo === 'fixo') {
    const mapa = turno === 'diurno' ? (escala.diurno_mapa || {}) : (escala.noturno_mapa || {});
    if (mapa[weekday]) return true;
    if (isAvulsoDia) {
      const lista = turno === 'diurno' ? (escala.diurno_cuidadoras || []) : (escala.noturno_cuidadoras || []);
      return lista.length > 0 || Object.values(mapa).some(Boolean);
    }
    return false;
  }
  if (modo === 'rotativo') {
    const lista = turno === 'diurno' ? (escala.diurno_cuidadoras || []) : (escala.noturno_cuidadoras || []);
    return lista.length > 0;
  }
  // CERT-OPS-03C (07/08/2026) — BUG real encontrado durante os testes de
  // prevenção de conflito (Etapa 5): a linha original `return turno ===
  // 'diurno'` decidia se o turno está ativo comparando com o literal
  // 'diurno' em vez de com o `modo` do PRÓPRIO turno que está sendo
  // perguntado — então, quando `noturno_modo==='24x24'` (que é exatamente o
  // payload real gravado por `EscalaPadraoForm.jsx`, linhas ~252-260: os
  // dois campos, diurno_modo e noturno_modo, vêm sempre '24x24' juntos),
  // `_verificarTurnoHoje(escala, weekday, 'noturno')` sempre devolvia
  // `false` (porque o parâmetro `turno` ali vale 'noturno', não 'diurno').
  // Isso derrubava `isNoturnoHoje`, portanto `cobre24hHoje` (=isDiurnoHoje
  // && isNoturnoHoje) nunca ficava `true`, o código nunca entrava no ramo
  // "Modo 24x24" (linha ~244) e caía no ramo padrão diurno/noturno, que só
  // reconhece 'rotativo'/'fixo' — nenhuma cuidadora era atribuída em NENHUM
  // dos dois turnos. Confirmado ao vivo com o payload exato produzido pelo
  // formulário real (teste `__realintegration__/bug-24x24.real.test.js`):
  // `gerados:1` mas `cuidadora_diurno_id`/`cuidadora_noturno_id` ausentes do
  // payload — plantão fantasma, sem nenhuma profissional escalada.
  // Correção: modo 24x24 sempre cobre o turno perguntado (é a definição do
  // próprio modo — "cobre o dia inteiro"), então basta `return true` aqui,
  // sem comparar com o literal 'diurno'.
  if (modo === '24x24') return true;
  return false;
}

/**
 * Lê e normaliza o campo `escala_personalizada` do paciente.
 * Valores aceitos (case-insensitive): 'diurno', 'noturno', '24h', 'folga', ''
 * Retorna null se não houver grade válida.
 *
 * @param {object} paciente
 * @returns {{ [dia: string]: string[] } | null}
 */
function _lerGradePersonalizada(paciente) {
  const raw = paciente?.escala_personalizada;
  if (!raw) return null;

  let obj;
  try { obj = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return null; }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;

  const grade = {};
  let temValido = false;

  WEEKDAY_KEYS.forEach(dia => {
    const v = String(obj[dia] ?? '').trim().toLowerCase();
    if (v === '24h') {
      grade[dia] = ['diurno','noturno'];
      temValido  = true;
    } else if (v === 'diurno' || v === 'noturno') {
      grade[dia] = [v];
      temValido  = true;
    } else {
      grade[dia] = [];
    }
  });

  return temValido ? grade : null;
}


// ─── A0.1 recovery: funções perdidas por truncamento em W1.2 ─────────────────

/**
 * Gera payloads de atendimento a partir de Alocações (profissional_clientes).
 * Pure function — zero I/O.
 *
 * Sprint W1.2 — geração por alocações de profissionais cadastrados.
 *
 * @param {object} params
 * @param {object}          params.paciente         — registro do paciente
 * @param {object}          params.grade            — { [dia: string]: string[] }
 * @param {string}          params.startDate        — 'YYYY-MM-DD'
 * @param {string}          params.endDate          — 'YYYY-MM-DD'
 * @param {object[]}        params.alocacoes        — profissional_clientes[] ativos
 * @param {object}          params.cuidById         — Map<id, cuidadora>
 * @param {Set<string>}     params.datasExistentes  — datas já gravadas
 * @param {function}        params.custoTurno       — (vinculo, turno) → number
 * @param {function}        params.faturamentoDiario— (paciente, date, cfg) → number
 * @param {function}        params.margemBruta      — (fat, custo) → { valor }
 * @returns {{ payloads: object[], gerados: number, pulados: number, conflitos: string[], erros: string[] }}
 */
export function gerarPayloadsAtendimentoPorAlocacoes({
  paciente,
  grade,
  startDate,
  endDate,
  alocacoes,
  cuidById,
  datasExistentes,
  custoTurno,
  faturamentoDiario,
  margemBruta,
  // CERT-OPS-03C (07/08/2026) — INV-E01: até esta correção, o modo Alocações
  // não recebia `mapaAlocadas`/`verificarConflito` e por isso não checava
  // conflito de cuidadora nenhuma, mesmo o Workflow Engine já construindo
  // `ctx._mapaAlocadas` para os 3 modos (etapa `construir_mapa_alocadas` de
  // `GERACAO_ESCALA_BASE`, compartilhada pelos 3). Não é regra de negócio
  // nova — é a MESMA checagem que o modo Escala Padrão já faz (linhas
  // ~305-323 acima), usando as mesmas funções puras de coverageEngine,
  // agora também aplicada aqui. Params opcionais (default = sem checagem)
  // para não quebrar nenhum chamador existente que ainda não os informe.
  mapaAlocadas      = new Map(),
  verificarConflito = () => ({ temConflito: false }),
}) {
  const payloads  = [];
  let gerados     = 0;
  let pulados     = 0;
  const conflitos = [];
  const erros     = [];

  // Separar alocações por turno preferencial
  const alocDiurno  = alocacoes.filter(a => !a.turno || a.turno === 'diurno');
  const alocNoturno = alocacoes.filter(a => a.turno === 'noturno');
  const diurno  = alocDiurno.length  > 0 ? alocDiurno  : alocacoes;
  const noturno = alocNoturno.length > 0 ? alocNoturno : alocacoes;

  let idxDiurno  = 0;
  let idxNoturno = 0;

  const _isoWeekA = (d) => {
    const tmp = new Date(d.getTime());
    tmp.setHours(0, 0, 0, 0);
    tmp.setDate(tmp.getDate() + 4 - (tmp.getDay() || 7));
    const yearStart = new Date(tmp.getFullYear(), 0, 1);
    return Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
  };

  let current = new Date(startDate + 'T12:00:00');
  const anchorStartA = new Date(startDate + 'T12:00:00');
  const datasAvulsasA = _normalizarDatasAvulsas(paciente, null);
  const fim   = new Date(endDate   + 'T12:00:00');

  while (current <= fim) {
    const weekday = WEEKDAY_KEYS[current.getDay()];
    const dataStr = current.toISOString().slice(0, 10);
    if (_devePularDiaRegime({ paciente, escala: null, dataStr, current, anchorStart: anchorStartA, datasAvulsasSet: datasAvulsasA })) {
      current = _addDay(current);
      continue;
    }
    const turnos  = grade[weekday] ?? [];

    if (turnos.length === 0) { current = _addDay(current); continue; }
    if (datasExistentes.has(dataStr)) { pulados++; current = _addDay(current); continue; }

    const temDiurnoHoje  = turnos.includes('diurno');
    const temNoturnoHoje = turnos.includes('noturno');

    const payload = {
      data:        current.toISOString(),
      semana:      _isoWeekA(current),
      paciente_id: paciente.id,
      origem:      'escala',
      faturamento: 0,
      custo_total: 0,
      lucro:       0,
      // BUGFIX-016 (BUG-E2E-012, achado relacionado): mesma correção do modo
      // Escala Padrão (`gerarPayloadsAtendimento`, acima) — grava a
      // expectativa explícita (PA-3.1.1) usando os mesmos booleanos que este
      // modo já calcula pra decidir se atribui cuidadora (`temDiurnoHoje`/
      // `temNoturnoHoje`), em vez de deixar `classificarAtendimento` cair no
      // fallback de grade genérica da modalidade.
      espera_diurno:  temDiurnoHoje,
      espera_noturno: temNoturnoHoje,
    };

    let custoTotal  = 0;
    let vincDiurno  = null;
    let vincNoturno = null;

    if (temDiurnoHoje && diurno.length > 0) {
      vincDiurno = diurno[idxDiurno % diurno.length];
      idxDiurno++;
      payload.cuidadora_diurno_id = vincDiurno.profissional_id;
      payload.tipo_diurno         = 'titular';
      payload.vinculo_diurno_id   = vincDiurno.id;
      custoTotal += custoTurno(vincDiurno, 'diurno') || 0;
    }

    if (temNoturnoHoje && noturno.length > 0) {
      vincNoturno = noturno[idxNoturno % noturno.length];
      idxNoturno++;
      payload.cuidadora_noturno_id = vincNoturno.profissional_id;
      payload.tipo_noturno         = 'titular';
      payload.vinculo_noturno_id   = vincNoturno.id;
      custoTotal += custoTurno(vincNoturno, 'noturno') || 0;
    }

    // CERT-OPS-03C (07/08/2026) — INV-E01: checagem de conflito de cuidadora,
    // mesmo critério do modo Escala Padrão (mesma cuidadora não pode ocupar
    // o mesmo turno em pacientes diferentes na mesma data). Dia inteiro é
    // pulado se qualquer um dos turnos atribuídos conflitar — mesma
    // semântica de "pulados"/"conflitos" já usada pelo modo Padrão, para
    // manter os dois modos consistentes entre si.
    const cuidDiurno  = payload.cuidadora_diurno_id;
    const cuidNoturno = payload.cuidadora_noturno_id;
    const conflitoLista = [];

    if (cuidDiurno && cuidDiurno === cuidNoturno) {
      const { temConflito } = verificarConflito(cuidDiurno, dataStr, '24h', mapaAlocadas);
      if (temConflito) conflitoLista.push(`${dataStr}: ${cuidById?.[cuidDiurno]?.nome || 'Profissional'} já alocada (24h)`);
    } else {
      if (cuidDiurno) {
        const { temConflito } = verificarConflito(cuidDiurno, dataStr, 'diurno', mapaAlocadas, cuidNoturno);
        if (temConflito) conflitoLista.push(`${dataStr}: ${cuidById?.[cuidDiurno]?.nome || 'Profissional'} já alocada (diurno)`);
      }
      if (cuidNoturno) {
        const { temConflito } = verificarConflito(cuidNoturno, dataStr, 'noturno', mapaAlocadas, cuidDiurno);
        if (temConflito) conflitoLista.push(`${dataStr}: ${cuidById?.[cuidNoturno]?.nome || 'Profissional'} já alocada (noturno)`);
      }
    }

    if (conflitoLista.length > 0) {
      conflitos.push(...conflitoLista);
      pulados++;
      current = _addDay(current);
      continue;
    }

    const is24x24Fat = !!(
      payload.cuidadora_diurno_id &&
      payload.cuidadora_diurno_id === payload.cuidadora_noturno_id
    );

    const fat = faturamentoDiario(paciente, current, {
      temDiurno:  !!payload.cuidadora_diurno_id,
      temNoturno: !!payload.cuidadora_noturno_id && !is24x24Fat,
      is24x24:    is24x24Fat,
    });

    // BUG-E2E-016 (CORREÇÃO 09, 18/08/2026): mesmo defeito e mesma correção
    // do modo Escala Padrão (`gerarPayloadsAtendimento`, acima) — quando a
    // mesma cuidadora é escolhida nas duas alocações (diurno e noturno) do
    // dia, é um único plantão de 24h; somar `custoTurno(vincDiurno,'diurno')
    // + custoTurno(vincNoturno,'noturno')` dobra o pagamento quando os dois
    // vínculos resolvem pro mesmo `valor_plantao`.
    if (is24x24Fat) {
      custoTotal = custoTurno(vincDiurno, 'diurno');
    }

    custoTotal          = Math.round(custoTotal * 100) / 100;
    payload.faturamento = fat;
    payload.custo_total = custoTotal;
    payload.lucro       = Math.round((margemBruta(fat, custoTotal)?.valor ?? 0) * 100) / 100;

    payloads.push(payload);
    gerados++;

    // Atualizar mapa em memória para próximas iterações do mesmo lote
    // (mesmo padrão do modo Escala Padrão) — protege contra conflito
    // dentro do próprio período gerado, não só contra atendimentos já
    // existentes no banco.
    // BUGFIX-005 (BUG-E2E-017): mapaAlocadas agora guarda {diurno, noturno}
    // separados por turno (ver coverageEngine/availability.js), em vez de um
    // único Set flat — mantém consistência do mapa em memória durante o
    // batch com a mesma granularidade por turno usada em verificarConflito.
    if (!mapaAlocadas.has(dataStr)) mapaAlocadas.set(dataStr, { diurno: new Set(), noturno: new Set() });
    if (cuidDiurno)  mapaAlocadas.get(dataStr).diurno.add(cuidDiurno);
    if (cuidNoturno) mapaAlocadas.get(dataStr).noturno.add(cuidNoturno);

    current = _addDay(current);
  }

  _reconciliarFaturamentoFixoPayloads(payloads, paciente, startDate, endDate);

  return { payloads, gerados, pulados, conflitos, erros };
}

/**
 * Gera payloads de atendimento a partir de um Plano Assistencial vigente.
 * Pure function — zero I/O.
 *
 * Sprint W1.2 — geração por modalidades do plano assistencial.
 * Não atribui cuidadoras — reserva os dias conforme o plano.
 *
 * @param {object} params
 * @param {object}          params.paciente         — registro do paciente
 * @param {object}          params.plano            — plano assistencial vigente
 * @param {object[]}        params.itensMod         — plano_itens (natureza=modalidade_assistencial)
 * @param {string}          params.startDate        — 'YYYY-MM-DD'
 * @param {string}          params.endDate          — 'YYYY-MM-DD'
 * @param {Set<string>}     params.datasExistentes  — datas já gravadas
 * @returns {{ payloads: object[], gerados: number, pulados: number, conflitos: string[], erros: string[] }}
 */
export function gerarPayloadsAtendimentoPorPlano({
  paciente,
  plano,
  itensMod,
  startDate,
  endDate,
  datasExistentes,
}) {
  const payloads  = [];
  let gerados     = 0;
  let pulados     = 0;
  const conflitos = [];
  const erros     = [];

  if (!itensMod || itensMod.length === 0) {
    return { payloads, gerados, pulados, conflitos, erros };
  }

  const _isoWeekP = (d) => {
    const tmp = new Date(d.getTime());
    tmp.setHours(0, 0, 0, 0);
    tmp.setDate(tmp.getDate() + 4 - (tmp.getDay() || 7));
    const yearStart = new Date(tmp.getFullYear(), 0, 1);
    return Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
  };

  // Verificar se um item do plano se aplica ao weekday
  const _itemAplicaDia = (item, weekday) => {
    const freq = item.frequencia || 'diaria';
    if (freq === 'diaria') return true;
    const dias = Array.isArray(item.dias_semana) ? item.dias_semana : [];
    if (freq === 'semanal') return dias.includes(weekday);
    // quinzenal / mensal / a_cada_x_dias — usa dias_semana se disponível
    return dias.length > 0 ? dias.includes(weekday) : true;
  };

  let current = new Date(startDate + 'T12:00:00');
  const fim   = new Date(endDate   + 'T12:00:00');

  while (current <= fim) {
    const weekday = WEEKDAY_KEYS[current.getDay()];
    const dataStr = current.toISOString().slice(0, 10);

    if (datasExistentes.has(dataStr)) {
      pulados++;
      current = _addDay(current);
      continue;
    }

    // Consolidar turnos exigidos pelo plano neste dia
    let temDiurno  = false;
    let temNoturno = false;
    let is24x24    = false;

    for (const item of itensMod) {
      if (!_itemAplicaDia(item, weekday)) continue;
      const t = item.turno || '';
      if (t === 'diurno')                    temDiurno  = true;
      else if (t === 'noturno')              temNoturno = true;
      else if (t === '24h' || t === '24x24') { temDiurno = true; temNoturno = true; is24x24 = true; }
    }

    if (!temDiurno && !temNoturno) {
      current = _addDay(current);
      continue;
    }

    // TASK-FIN-023: faturamento estimado pelas taxas do paciente (sem
    // cuidadora atribuída) — mesma regra oficial usada por Escala Padrão,
    // Alocações e AtendimentoFormModal (faturamentoDiarioPaciente,
    // escalaShared.js), incluindo o mesmo arredondamento final. Antes,
    // este bloco reimplementava manualmente apenas o ramo por_plantao,
    // ignorando mensal/quinzenal/semanal/por_hora e o cadastro comercial
    // do paciente para qualquer outra forma de cobrança.
    const fat = faturamentoDiarioPaciente(paciente, current, { temDiurno, temNoturno, is24x24 });

    payloads.push({
      data:                  current.toISOString(),
      semana:                _isoWeekP(current),
      paciente_id:           paciente.id,
      // GAP-SCHEMA-003 (C25): era `'plano'`, valor FORA do enum de
      // `atendimentos.origem` (manual, escala, plano_assistencial, ia,
      // substituicao). Diferente dos outros fantasmas desta frente, um select
      // inválido NÃO é descartado em silêncio — é RECUSADO. Medido contra o
      // banco real: `validation_invalid_value: Invalid value plano`.
      //
      // Consequência viva: a geração "Pelo PAD (modalidades)" falhava em TODO
      // create; `criados` ficava 0 e, como havia payloads, o handler ainda
      // devolvia sucesso com `_gerados: 0`. O operador via "0 atendimento(s)
      // gerado(s)" sem entender por quê.
      //
      // `plano_assistencial` é o valor oficial do enum desde a migration 008.
      origem:                'plano_assistencial',
      plano_assistencial_id: plano?.id || null,
      faturamento:           fat,
      custo_total:           0,
      lucro:                 0,
      // BUGFIX-016 (BUG-E2E-012, achado relacionado): mesma correção dos
      // modos Escala Padrão/Alocações (acima) — grava a expectativa
      // explícita (PA-3.1.1) usando os mesmos booleanos que este modo já
      // calcula (`temDiurno`/`temNoturno`, consolidados a partir dos itens
      // do Plano aplicáveis ao dia), em vez de deixar `classificarAtendimento`
      // cair no fallback de grade genérica da modalidade.
      espera_diurno:  temDiurno,
      espera_noturno: temNoturno,
    });

    gerados++;
    current = _addDay(current);
  }

  _reconciliarFaturamentoFixoPayloads(payloads, paciente, startDate, endDate);

  return { payloads, gerados, pulados, conflitos, erros };
}
