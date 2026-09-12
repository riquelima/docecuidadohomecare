// Utilitários compartilhados do módulo de Escala: grade semanal do paciente,
// custo de cuidadora e classificação funcional dos profissionais.
// Centralizado aqui para ser reaproveitado por useGerarEscala, pela Lista,
// pelo Calendário, pela Cobertura e pela visão Por Profissional — evita
// duplicar a mesma lógica de grade em vários arquivos.
//
// F2.1: classificarAtendimento e calcularCobertura agora são adapters do CoverageEngine.
// A assinatura pública permanece idêntica — callers não precisam mudar.

import { addDays, format } from 'date-fns';
// TASK-OPS-001A: catálogo estático oficial centralizado em catalogoEstatico — sem duplicação
import { DIAS_POR_TIPO_ATENDIMENTO, TURNOS_POR_TIPO_ATENDIMENTO } from './escalaEngine/catalogoEstatico';
// M1: versão async do gerador — usa o banco via EscalaEngine
import { gerarGradeSemanal as _gerarGradeAsync } from './escalaEngine/generator';
// F2.1: CoverageEngine como única fonte de verdade para cobertura
import { classificarAtendimento as _ceClassificar, calcularCobertura as _ceCalcular } from './coverageEngine';

export const WEEKDAY_KEYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
export const WEEKDAY_LABELS = { dom: 'Dom', seg: 'Seg', ter: 'Ter', qua: 'Qua', qui: 'Qui', sex: 'Sex', sab: 'Sáb' };

// ─── Custo de cuidadora / vínculo profissional × paciente ────────────────────
// TASK-PAG-001: consolidação da regra oficial de custo. A implementação única
// agora vive em financialEngine/calculator.js (calcCustoCuidadora/
// custoDoVinculo/resolverCustoPlantao/acharVinculo) — este arquivo apenas
// reexporta, sob os mesmos nomes já usados em todo o projeto, para que
// nenhum import existente (`@/lib/escalaShared`) precise mudar. `custoCuidadora`
// é um alias de `calcCustoCuidadora` (mesma função, nome histórico preservado).
// TASK-PAG-002: também reexporta as versões estruturadas/endurecidas
// (`resolverVinculoAtivo`, `resolverCustoPlantaoDetalhado`), para consumidores
// futuros que precisem tratar duplicidade de vínculo ou ausência de valor
// explicitamente, em vez de receber `null`/0 silencioso.
export {
  calcCustoCuidadora as custoCuidadora,
  custoDoVinculo,
  resolverCustoPlantao,
  acharVinculo,
  resolverVinculoAtivo,
  resolverCustoPlantaoDetalhado,
} from './financialEngine/calculator';

/**
 * BUGFIX-006/BUG-E2E-018: quantos dias do mês de `dateObj` a grade semanal do
 * paciente (`getGradeDoPaciente` — personalizada OU catálogo estático da
 * modalidade, a MESMA fonte já usada por `gerarPayloadsAtendimentoPorPlano`
 * para esta mesma função, ver abaixo) realmente cobre com algum turno
 * (diurno ou noturno). Modalidades que cobrem todos os 7 dias da semana (24
 * Horas, Diurno/Noturno Todos os Dias, 12x36) sempre retornam o mesmo valor
 * que `diasNoMes` — nenhuma mudança de comportamento nesse caso.
 */
function _diasFaturaveisNoMes(paciente, dateObj) {
  const grade = getGradeDoPaciente(paciente);
  const ano = dateObj.getFullYear();
  const mes = dateObj.getMonth();
  const totalDiasMes = new Date(ano, mes + 1, 0).getDate();
  let count = 0;
  for (let dia = 1; dia <= totalDiasMes; dia++) {
    const weekday = WEEKDAY_KEYS[new Date(ano, mes, dia).getDay()];
    if ((grade[weekday] || []).length > 0) count++;
  }
  return count;
}

/**
 * BUGFIX-006/BUG-E2E-018: quantos dias da semana (de 7) a grade do paciente
 * cobre — usado apenas pelo ramo `semanal`, que independe de mês/ano.
 */
function _diasFaturaveisNaSemana(paciente) {
  const grade = getGradeDoPaciente(paciente);
  return WEEKDAY_KEYS.filter(dia => (grade[dia] || []).length > 0).length;
}

/**
 * Faturamento (receita) de um dia para o paciente, conforme o tipo de cobrança.
 * Fonte ÚNICA usada pela geração de escala (por Escala Padrão e por Alocações) —
 * não duplica essa regra em cada gerador. Não depende de QUEM trabalha, exceto
 * no `por_plantao`, que conta os turnos efetivamente cobertos no dia.
 *
 * BUGFIX-006/BUG-E2E-018 (18/08/2026): esta função é chamada UMA VEZ POR
 * ATENDIMENTO GERADO — isto é, só nos dias em que a grade do paciente
 * realmente tem algum turno (o loop de geração pula o dia inteiro ANTES de
 * chamar esta função quando não há turno configurado nesse dia — ver
 * `escalaEngine/generator.js`). Os ramos `mensal`/`quinzenal`/`semanal`
 * dividiam o valor contratado pelos dias CORRIDOS do período (mês civil
 * inteiro / semana inteira de 7 dias) em vez de pelos dias REALMENTE
 * faturáveis segundo a grade — subfaturando sistematicamente qualquer
 * modalidade que não cubra os 7 dias da semana (ex.: "Segunda a Sexta": a
 * soma do faturamento de um mês inteiro nunca chegava ao valor contratado,
 * ficando na proporção dias-úteis/dias-corridos do mês). Corrigido para
 * dividir pelos dias efetivamente cobertos pela grade do paciente
 * (`_diasFaturaveisNoMes`/`_diasFaturaveisNaSemana`) — para modalidades que
 * já cobrem todos os 7 dias da semana isso é uma mudança de ZERO
 * comportamento (o divisor continua sendo o mesmo `diasNoMes`/7). Fallback
 * para o divisor antigo (dias corridos) apenas quando a grade não indica
 * nenhum dia coberto (ex.: "Personalizado"/"Avulsos" sem grade configurada)
 * — nunca divide por zero, nunca regride um caso hoje sem grade conhecida.
 */
export function faturamentoDiarioPaciente(paciente, dateObj, { temDiurno = false, temNoturno = false, is24x24 = false } = {}) {
  const diasNoMes = new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0).getDate();
  const tc = paciente?.tipo_cobranca || paciente?.forma_cobranca;
  let fat = 0;

  if (tc === 'mensal' && paciente?.valor_contrato_mensal) {
    const diasFaturaveis = _diasFaturaveisNoMes(paciente, dateObj) || diasNoMes;
    fat = paciente.valor_contrato_mensal / diasFaturaveis;
  } else if (tc === 'quinzenal' && paciente?.valor_quinzenal) {
    const diasFaturaveis = _diasFaturaveisNoMes(paciente, dateObj) || diasNoMes;
    fat = (paciente.valor_quinzenal * 2) / diasFaturaveis;
  } else if (tc === 'semanal' && paciente?.valor_semanal) {
    const diasFaturaveis = _diasFaturaveisNaSemana(paciente) || 7;
    fat = paciente.valor_semanal / diasFaturaveis; // valor por semana ÷ dias realmente cobertos
  } else if (tc === 'por_plantao') {
    if (is24x24) {
      fat = (paciente?.valor_plantao_diurno || 0) + (paciente?.valor_plantao_noturno || 0);
    } else {
      if (temDiurno) fat += paciente?.valor_plantao_diurno || 0;
      if (temNoturno) fat += paciente?.valor_plantao_noturno || 0;
    }
  } else if (tc === 'por_hora') {
    fat = (paciente?.valor_hora || 0) * (paciente?.horas_contratadas || 0);
  } else {
    fat = paciente?.valor_diario || 0; // fallback: valor diário cadastrado
  }
  return Math.round(fat * 100) / 100;
}

// ─── GL-002-R1 · FATURAMENTO FIXO POR PERÍODO (P0 GL002-FIN-001) ──────────────
//
// REGRA DE NEGÓCIO (decisão do PO, GL-002-R1 §4): um contrato de cobrança
// FIXA por período (mensal/quinzenal/semanal) fatura, NO PERÍODO, o valor
// CONTRATADO — NUNCA um valor derivado automaticamente da quantidade de dias
// ou de atendimentos gerados na escala. R$ 7.500/mês → R$ 7.500 no mês, com 10
// ou com 31 atendimentos.
//
// CAUSA RAIZ que isto resolve: `competenciaApuracao` somava
// `faturamentoDiarioPaciente` (uma TAXA DIÁRIA = valor ÷ dias-da-grade-no-mês)
// UMA VEZ POR ATENDIMENTO ELEGÍVEL. A premissa documentada em
// `faturamentoDiarioPaciente` ("é chamada só nos dias da grade") só vale para
// `escalaEngine/generator.js`; a apuração itera sobre ATENDIMENTOS, que podem
// ser mais ou menos que os dias da grade — então a soma divergia do contratado
// (BUG-E2E-018 corrigiu o subfaturamento na geração e, sem querer, abriu
// superfaturamento na apuração — ver GL-002-R1).
//
// CORREÇÃO ARQUITETURAL (GL-002-R1 §6/§7): a modalidade é determinada pela
// configuração comercial JÁ RESOLVIDA (fonte de verdade — nunca inferida pela
// presença/ausência de snapshot). Para as modalidades FIXO por período, o
// total do período é reconstruído SOMANDO a taxa diária SOBRE OS DIAS DA GRADE
// DENTRO DO PERÍODO (não sobre os atendimentos) — reutilizando a MESMA função
// `faturamentoDiarioPaciente` (fonte única da regra de faturamento). Assim:
//   • independe da quantidade de atendimentos (7.500 → 7.500);
//   • período parcial (vigência/pró-rata) → soma menos dias de grade →
//     total proporcional;
//   • modalidades por unidade (por_plantao/por_hora/diario) NÃO usam este
//     caminho — continuam somando por atendimento (cada plantão/hora/diária é
//     uma unidade real entregue).
export const MODALIDADES_FATURAMENTO_FIXO_PERIODO = Object.freeze(['mensal', 'quinzenal', 'semanal']);

/**
 * A cobrança do paciente é FIXA por período (o total do período é o valor
 * contratado, não a soma de valores diários pela quantidade de atendimentos)?
 * Decidido pela modalidade resolvida (`tipo_cobranca`/`forma_cobranca`).
 */
export function ehFaturamentoFixoPorPeriodo(paciente) {
  const tc = paciente?.tipo_cobranca || paciente?.forma_cobranca;
  return MODALIDADES_FATURAMENTO_FIXO_PERIODO.includes(tc);
}

/** Converte "YYYY-MM-DD" (ou "YYYY-MM-DD HH:MM:SS.sssZ") em Date local (meio-dia
 *  evita saltos de fuso). Retorna null se não for uma data válida. */
function _parseDataLocal(v) {
  if (!v) return null;
  const s = String(v).slice(0, 10);
  const partes = s.split('-').map(Number);
  if (partes.length !== 3 || partes.some((n) => !Number.isFinite(n) || n <= 0)) return null;
  const [ano, mes, dia] = partes;
  return new Date(ano, mes - 1, dia, 12, 0, 0);
}

/**
 * Faturamento TOTAL de um paciente FIXO por período dentro de [inicio, fim].
 * Soma `faturamentoDiarioPaciente` APENAS nos dias em que a grade do paciente
 * tem algum turno, dentro do período — NUNCA sobre a quantidade de
 * atendimentos. Para um período que cobre o mês inteiro isso reconstrói
 * exatamente o valor contratado; para um período parcial, o proporcional
 * (pró-rata pelos dias de grade presentes).
 *
 * @param {object} paciente — objeto com a config resolvida (tipo_cobranca + valor)
 * @param {string|Date} periodoInicio
 * @param {string|Date} periodoFim
 * @returns {number|null} total do período, ou null quando não aplicável
 *   (modalidade não-fixa ou nenhum dia de grade no período) — nesse caso o
 *   chamador deve cair no caminho de acumulação por atendimento.
 */
export function faturamentoFixoNoPeriodo(paciente, periodoInicio, periodoFim) {
  if (!ehFaturamentoFixoPorPeriodo(paciente)) return null;
  const ini = periodoInicio instanceof Date ? periodoInicio : _parseDataLocal(periodoInicio);
  const fim = periodoFim instanceof Date ? periodoFim : _parseDataLocal(periodoFim);
  if (!ini || !fim || fim < ini) return null;

  const tc = paciente?.tipo_cobranca || paciente?.forma_cobranca;

  // Valor contratado equivalente ao ciclo e o denominador de referência —
  // MESMA convenção de `faturamentoDiarioPaciente` (mensal→valor_contrato_mensal
  // ÷ dias-da-grade-no-mês; quinzenal→valor_quinzenal×2 ÷ dias-da-grade-no-mês;
  // semanal→valor_semanal ÷ dias-da-grade-na-semana). Aqui o total é calculado
  // NO NÍVEL DO PERÍODO (valorCiclo × diasDeGradeNoPeriodo ÷ denominadorRef),
  // com UM único arredondamento no fim — evita a deriva de centavos que a soma
  // de taxas diárias já arredondadas acumularia. Período que cobre o mês
  // inteiro → diasDeGradeNoPeriodo == denominadorRef → total EXATO = valor
  // contratado (R$ 7.500 → R$ 7.500, sem centavos de sobra).
  let valorCiclo = 0;
  let refNoMes = false; // true: denominador é dias-de-grade-no-mês; false: na-semana
  if (tc === 'mensal') { valorCiclo = Number(paciente?.valor_contrato_mensal) || 0; refNoMes = true; }
  else if (tc === 'quinzenal') { valorCiclo = (Number(paciente?.valor_quinzenal) || 0) * 2; refNoMes = true; }
  else if (tc === 'semanal') { valorCiclo = Number(paciente?.valor_semanal) || 0; refNoMes = false; }
  if (valorCiclo <= 0) return null; // modalidade fixa mas sem valor contratado → deixa acumular

  const refDate = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate(), 12, 0, 0);
  const denominadorRef = refNoMes ? _diasFaturaveisNoMes(paciente, refDate) : _diasFaturaveisNaSemana(paciente);
  if (!denominadorRef || denominadorRef <= 0) return null; // sem grade conhecida → acumula

  // Dias de grade DENTRO do período (nunca a quantidade de atendimentos).
  const grade = getGradeDoPaciente(paciente);
  let diasDeGradeNoPeriodo = 0;
  const cursor = new Date(refDate);
  const limite = new Date(fim.getFullYear(), fim.getMonth(), fim.getDate(), 12, 0, 0);
  let guarda = 0; // trava de segurança contra loop infinito (períodos absurdos)
  while (cursor <= limite && guarda < 3700) {
    const wk = WEEKDAY_KEYS[cursor.getDay()];
    if ((grade[wk] || []).length > 0) diasDeGradeNoPeriodo += 1;
    cursor.setDate(cursor.getDate() + 1);
    guarda += 1;
  }
  if (diasDeGradeNoPeriodo === 0) return null; // nenhum dia de grade no período → acumula

  return Math.round((valorCiclo * diasDeGradeNoPeriodo / denominadorRef) * 100) / 100;
}

/**
 * Valor diário equivalente de um paciente — para exibição em KPIs de carteira.
 * Normaliza qualquer tipo de cobrança para uma taxa diária média usando 30 dias
 * como denominador padrão. NÃO depende de data — adequado para indicadores de
 * Valor Médio Diário, drill-downs e qualquer cálculo que não seja por dia específico.
 *
 * Para cálculo por data concreta (geração de escala), usar faturamentoDiarioPaciente().
 */
export function valorMedioDiarioPaciente(paciente) {
  const tc = paciente?.tipo_cobranca || paciente?.forma_cobranca;
  const DIAS_MES_MEDIO = 30; // média padrão para KPIs — independente do mês real

  if (tc === 'mensal' && paciente?.valor_contrato_mensal) {
    return Math.round((paciente.valor_contrato_mensal / DIAS_MES_MEDIO) * 100) / 100;
  }
  if (tc === 'quinzenal' && paciente?.valor_quinzenal) {
    return Math.round(((paciente.valor_quinzenal * 2) / DIAS_MES_MEDIO) * 100) / 100;
  }
  if (tc === 'semanal' && paciente?.valor_semanal) {
    return Math.round((paciente.valor_semanal / 7) * 100) / 100;
  }
  if (tc === 'por_plantao') {
    // Assume 1 plantão completo por dia (soma diurno + noturno se for 24h)
    return (paciente?.valor_plantao_diurno || 0) + (paciente?.valor_plantao_noturno || 0);
  }
  if (tc === 'por_hora') {
    return (paciente?.valor_hora || 0) * (paciente?.horas_contratadas || 0);
  }
  // fallback: diario, pacote, personalizada ou sem tipo definido
  return paciente?.valor_diario || 0;
}

/**
 * Lê a grade semanal personalizada do paciente (campo escala_personalizada).
 * Retorna null se não houver grade personalizada válida.
 */
export function lerGradeSemanal(paciente) {
  const raw = paciente?.escala_personalizada;
  if (!raw) return null;

  let obj;
  try {
    obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;

  const grade = {};
  let temAlgumDiaValido = false;

  WEEKDAY_KEYS.forEach(dia => {
    const valorBruto = obj[dia];
    const valor = (valorBruto === null || valorBruto === undefined) ? '' : String(valorBruto).trim().toLowerCase();

    if (valor === '24h') {
      grade[dia] = ['diurno', 'noturno'];
      temAlgumDiaValido = true;
    } else if (valor === 'diurno') {
      grade[dia] = ['diurno'];
      temAlgumDiaValido = true;
    } else if (valor === 'noturno') {
      grade[dia] = ['noturno'];
      temAlgumDiaValido = true;
    } else {
      grade[dia] = [];
    }
  });

  return temAlgumDiaValido ? grade : null;
}

/**
 * Fallback síncrono: deriva dias/turnos do tipo_atendimento oficial usando o
 * catálogo estático (mesma fonte usada pelo Resolver como rede de segurança).
 * Mantido para os consumidores síncronos existentes (CoverageEngine, modais).
 * Para nova lógica, prefira `getGradeDoPacienteAsync()`.
 */
export function gradeFallbackPorModalidade(paciente) {
  const modalidade = paciente?.tipo_atendimento || '';
  const dias   = DIAS_POR_TIPO_ATENDIMENTO[modalidade]   || [];
  const turnos = TURNOS_POR_TIPO_ATENDIMENTO[modalidade] || [];

  const grade = {};
  WEEKDAY_KEYS.forEach(dia => {
    grade[dia] = dias.includes(dia) ? turnos : [];
  });
  return grade;
}

/**
 * Grade semanal final (síncrona): personalizada se existir, senão a da modalidade.
 * API 100% compatível com o código anterior.
 */
export function getGradeDoPaciente(paciente) {
  return lerGradeSemanal(paciente) || gradeFallbackPorModalidade(paciente);
}

/**
 * [M1] Grade semanal via EscalaEngine (assíncrona).
 * Lê configuração do banco, com fallback automático para os mapas legados.
 * Use este método em novo código e em componentes que já usam async.
 *
 * @param {object} paciente
 * @returns {Promise<{ grade: object, fonte: string, config: object|null }>}
 */
export async function getGradeDoPacienteAsync(paciente) {
  return _gerarGradeAsync(paciente);
}

// ─── Classificação funcional dos profissionais (escala) ──────────────────────
export const CLASSIFICACAO_ESCALA_OPTIONS = [
  'Cuidadora Diurna',
  'Cuidadora Noturna',
  'Folguista',
  'Plantonista',
  'Técnico de Enfermagem',
  'Enfermeiro',
  'Fisioterapeuta',
  'Nutricionista',
];

export const CLASSIFICACAO_ESCALA_COLORS = {
  'Cuidadora Diurna':       'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  'Cuidadora Noturna':      'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  'Folguista':              'bg-slate-100 text-slate-700 dark:bg-slate-800/50 dark:text-slate-300',
  'Plantonista':            'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  'Técnico de Enfermagem':  'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/40 dark:text-cyan-300',
  'Enfermeiro':             'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
  'Fisioterapeuta':         'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  'Nutricionista':          'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
};

export const classificacaoColor = (valor) =>
  CLASSIFICACAO_ESCALA_COLORS[valor] || 'bg-muted text-muted-foreground';

// Duração padrão de um turno, em horas — usado para agregações (Por Profissional).
// 12h é o padrão de plantão diurno/noturno (12x36) da operação Home Care.
export const HORAS_POR_TURNO = 12;

// Badges de cobertura por atendimento (Lista, modal do dia, e futuramente o
// Mapa de Cobertura) — mantidos centralizados para reaproveitar exatamente
// as mesmas cores em qualquer tela que precisar exibir esse indicador.
export const COBERTURA_BADGE_COLORS = {
  completa:       'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  parcial:        'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  sem_cobertura:  'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
};
export const COBERTURA_BADGE_LABELS = {
  completa: 'Completa',
  parcial: 'Parcial',
  sem_cobertura: 'Sem Cobertura',
};

/**
 * Classifica um único atendimento (paciente + dia, diurno e noturno juntos)
 * comparando o que a grade do paciente espera para aquele dia da semana
 * contra quem está de fato atribuído. É a peça central reaproveitada pela
 * Lista, pelo modal "todos os pacientes do dia" e, no futuro, pelo Mapa de
 * Cobertura — qualquer mudança na regra de cobertura só precisa ser feita
 * uma vez aqui.
 *
 * Retorna:
 *  - cobertura: 'completa' | 'parcial' | 'sem_cobertura'
 *  - status: texto curto pronto pra exibir (ex: "Titular", "Substituição", "Sem cobertura noturna")
 *  - diurnoEsperado / noturnoEsperado: booleanos (a grade espera esse turno nesse dia?)
 */
/**
 * F2.1: Adapter → CoverageEngine.classificarAtendimento
 *
 * Mantém a mesma assinatura pública (atendimento, paciente) para zero mudanças
 * nos callers (EscalaPage, DiaPacientesModal).
 * Delega para CE passando getGradeDoPaciente como callback.
 */
export function classificarAtendimento(atendimento, paciente) {
  const res = _ceClassificar({ atendimento, paciente, getGrade: getGradeDoPaciente });
  if (res.ok) return res.dados;
  // fallback seguro em caso de erro interno do CE
  return {
    cobertura: 'sem_cobertura',
    status: 'Erro na classificação',
    diurnoEsperado: false,
    noturnoEsperado: false,
    diurnoCoberto: !!atendimento?.cuidadora_diurno_id,
    noturnoCoberto: !!atendimento?.cuidadora_noturno_id,
  };
}

/**
 * F2.1: Adapter → CoverageEngine.calcularCobertura
 *
 * Mantém a mesma assinatura pública (pacientes, atendimentosLeves, startDate, endDate)
 * para zero mudanças nos callers (CoberturaView, EscalaPage).
 * Delega para CE passando getGradeDoPaciente como callback getGrade.
 *
 * Retorna array por paciente: { paciente, esperados, cobertos, status }
 * status ∈ 'coberto' | 'parcial' | 'sem_cobertura' | 'sem_config'.
 */
export function calcularCobertura(pacientes, atendimentosLeves, startDate, endDate) {
  const res = _ceCalcular({ pacientes, atendimentosLeves, startDate, endDate, getGrade: getGradeDoPaciente });
  return res.ok ? res.dados : [];
}
