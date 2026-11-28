/**
 * financialEngine/calculator.js
 * Centraliza todos os cálculos financeiros puros do sistema.
 * Zero dependência de PocketBase ou React — apenas funções puras.
 *
 * Imports permitidos: errorCodes (leaf node), logger (leaf node).
 */

import { toNum, safeDivide, calcPercentual, normalizarSaldo, criarObservacao, CODIGOS_FE, resultadoSucesso, resultadoErro } from './errorCodes.js';
import { logAviso } from './logger.js';

// ─── RECEITA ─────────────────────────────────────────────────────────────────

/**
 * FIN-001: Receita bruta = soma de faturamento dos atendimentos.
 * @param {Array<{faturamento?: number}>} atendimentos
 */
export const calcReceitaBruta = (atendimentos = []) =>
  atendimentos.reduce((sum, a) => sum + toNum(a.faturamento), 0);

/**
 * FIN-002: Custo total = soma de custo_total dos atendimentos.
 * @param {Array<{custo_total?: number}>} atendimentos
 */
export const calcCustoTotalAtendimentos = (atendimentos = []) =>
  atendimentos.reduce((sum, a) => sum + toNum(a.custo_total), 0);

/**
 * FIN-012 a FIN-017: Valor a receber por tipo de cobrança.
 *
 * Tipos suportados: por_plantao | mensal | quinzenal | semanal | diario | por_hora
 * Fallback: soma faturamento dos atendimentos.
 *
 * @param {{ tipo_cobranca, valor_plantao_diurno, valor_plantao_noturno,
 *            valor_contrato_mensal, valor_quinzenal, valor_semanal,
 *            valor_diario, horas_contratadas, valor_hora }} paciente
 * @param {Array} atendimentosPaciente
 * @param {number} diasMes
 * @returns {{ valorReceber: number, descricao: string, observacoes: FinancialObservacao[] }}
 */
function _deduplicarAtendimentosPorPacienteData(atendimentos = []) {
  const vistos = new Set();
  const unicos = [];
  for (const a of atendimentos || []) {
    if (!a || a.estado === 'cancelado') continue;
    const pacKey = a.paciente_id || '_';
    const dataKey = a.data ? String(a.data).slice(0, 10) : '';
    if (dataKey) {
      const chave = `${pacKey}::${dataKey}`;
      if (vistos.has(chave)) continue;
      vistos.add(chave);
    }
    unicos.push(a);
  }
  return unicos;
}

export const calcValorReceber = (paciente, atendimentosPaciente = [], diasMes = 30) => {
  const observacoes = [];
  const tc = paciente?.tipo_cobranca || paciente?.forma_cobranca;

  // C024: nunca duplicar faturamento caso haja registros repetidos na mesma (paciente_id, data)
  const atendimentosUnicos = _deduplicarAtendimentosPorPacienteData(atendimentosPaciente);

  const realizados = atendimentosUnicos.filter(
    a => a.cuidadora_diurno_id || a.cuidadora_noturno_id
  ).length;

  let valorReceber = 0;
  let descricao = '';

  // GL-003 FIN-R0-002 (achado 21/08/2026): os 6 ramos nomeados abaixo (ao
  // contrário do ramo Fallback, que já usava FE003/FE005) nunca registravam
  // nenhuma observação quando `tc` era um tipo de cobrança RECONHECIDO mas o
  // campo de valor correspondente estava ausente/zerado — produzindo um
  // R$0 indistinguível de "cobrança R$0 legítima" (ex.: por_hora com
  // horas_contratadas/valor_hora ausentes). `_semObservacao` centraliza o
  // critério de quando um R$0 é suspeito o bastante para avisar, sem
  // reclassificar como suspeito um R$0 legítimo (ex.: mensal com valor
  // configurado em R$0 de propósito, ou diário/por_hora sem nenhum
  // atendimento realizado ainda no período — nesses casos R$0 é o valor
  // correto, não uma configuração incompleta).
  const _avisoConfigIncompleta = (campoFaltante) => {
    observacoes.push(criarObservacao(
      CODIGOS_FE.FE008,
      `Tipo de cobrança "${tc}" reconhecido, mas ${campoFaltante} — valor a receber calculado como R$0 pode não refletir o valor real.`,
    ));
  };

  if (tc === 'por_plantao') {
    // FIN-012 — receita cobrada por cada turno coberto ao paciente, mesmo quando
    // a mesma cuidadora cobre diurno + noturno em regime 24h (parity com escalaShared/competenciaApuracao)
    const diurnos  = atendimentosUnicos.filter(a => a.cuidadora_diurno_id).length;
    const noturnos = atendimentosUnicos.filter(a => a.cuidadora_noturno_id).length;
    valorReceber =
      diurnos  * toNum(paciente.valor_plantao_diurno) +
      noturnos * toNum(paciente.valor_plantao_noturno);
    descricao = `${diurnos} plantão(ões) diurno + ${noturnos} noturno`;
    // Houve plantão coberto, mas nenhum valor configurado para cobrá-lo.
    if (valorReceber === 0 && (diurnos > 0 || noturnos > 0) &&
        !toNum(paciente.valor_plantao_diurno) && !toNum(paciente.valor_plantao_noturno)) {
      _avisoConfigIncompleta('"valor_plantao_diurno"/"valor_plantao_noturno" não estão configurados');
    }

  } else if (tc === 'mensal') {
    // FIN-013
    valorReceber = toNum(paciente.valor_contrato_mensal);
    descricao = 'Mensalidade fixa';
    if (valorReceber === 0) _avisoConfigIncompleta('"valor_contrato_mensal" não está configurado');

  } else if (tc === 'quinzenal') {
    // FIN-014
    valorReceber = toNum(paciente.valor_quinzenal) * 2;
    descricao = '2 quinzenas';
    if (valorReceber === 0) _avisoConfigIncompleta('"valor_quinzenal" não está configurado');

  } else if (tc === 'semanal') {
    // FIN-015
    const semanas = Math.ceil(diasMes / 7);
    valorReceber = toNum(paciente.valor_semanal) * semanas;
    descricao = `${semanas} semana(s)`;
    if (valorReceber === 0) _avisoConfigIncompleta('"valor_semanal" não está configurado');

  } else if (tc === 'diario' || tc === 'diaria') {
    // FIN-016 — AUDITORIA_001: schema (forma_cobranca) tem "diaria" e "diario" como
    // valores distintos por histórico de migration; aceitar ambos aqui evita que
    // registros antigos gravados como "diaria" caiam no branch padrão (sem cálculo).
    valorReceber = toNum(paciente.valor_diario) * realizados;
    descricao = `${realizados} plantão(ões) realizado(s) × R$${paciente.valor_diario}`;
    // Houve atendimento realizado, mas nenhum valor diário configurado.
    if (valorReceber === 0 && realizados > 0 && !toNum(paciente.valor_diario)) {
      _avisoConfigIncompleta('"valor_diario" não está configurado');
    }

  } else if (tc === 'por_hora') {
    // FIN-017
    const horas = toNum(paciente.horas_contratadas) * realizados;
    valorReceber = horas * toNum(paciente.valor_hora);
    descricao = `${horas}h (realizadas) × R$${paciente.valor_hora}`;
    // GL-003 FIN-R0-002: houve atendimento realizado, mas horas_contratadas
    // e/ou valor_hora não estão configurados — R$0 silencioso confirmado.
    if (valorReceber === 0 && realizados > 0 &&
        (!toNum(paciente.horas_contratadas) || !toNum(paciente.valor_hora))) {
      const faltando = [];
      if (!toNum(paciente.horas_contratadas)) faltando.push('"horas_contratadas"');
      if (!toNum(paciente.valor_hora)) faltando.push('"valor_hora"');
      _avisoConfigIncompleta(`${faltando.join(' e ')} não ${faltando.length > 1 ? 'estão' : 'está'} configurado(s)`);
    }

  } else {
    // Fallback
    valorReceber = atendimentosUnicos.reduce((s, a) => s + toNum(a.faturamento), 0);
    descricao = `${atendimentosUnicos.length} atendimento(s) (fallback)`;
    if (tc) {
      observacoes.push(criarObservacao(CODIGOS_FE.FE003, `Tipo de cobrança desconhecido: "${tc}"`));
    } else {
      observacoes.push(criarObservacao(CODIGOS_FE.FE005, 'Paciente sem tipo de cobrança definido'));
    }
  }

  return { valorReceber, descricao, realizados, observacoes };
};

// ─── CUSTO / PAGAMENTO ────────────────────────────────────────────────────────

/**
 * FIN-009: Custo efetivo de uma cuidadora incluindo encargos.
 * custoCuidadora = (valor_plantao ?? valor_diario) × (1 + percentual_encargos/100)
 *
 * @param {{ valor_plantao?, valor_diario?, percentual_encargos? }} cuidadora
 */
export const calcCustoCuidadora = (cuidadora) => {
  if (!cuidadora) return 0;
  const base     = toNum(cuidadora.valor_plantao ?? cuidadora.valor_diario);
  const encargos = toNum(cuidadora.percentual_encargos);
  return base * (1 + encargos / 100);
};

// ─── Vínculo profissional × paciente (profissional_clientes) ─────────────────
// TASK-PAG-001: consolidado aqui a partir de escalaShared.js — única
// implementação da regra de custo por vínculo em todo o projeto. O valor do
// plantão pertence ao VÍNCULO, não ao cadastro da pessoa; estas funções são a
// fonte única para resolver o custo a partir do vínculo, com fallback seguro
// para o valor-base do cadastro (calcCustoCuidadora). escalaShared.js
// reexporta estas mesmas funções (não as reimplementa) para não alterar
// nenhum import já existente no projeto.

/**
 * FIN-009b: Custo de um turno (diurno/noturno) a partir do vínculo. Prioriza
 * o valor específico do turno; se ausente, usa valor_plantao do vínculo.
 * Aplica os encargos do vínculo, se informados. Retorna null quando o
 * vínculo não define valor algum (para que o chamador caia no fallback
 * calcCustoCuidadora).
 *
 * GL-003 ALOC-CUSTO-001 (Certificação Integral, 22/08/2026) — CORREÇÃO 05:
 * `profissional_clientes.valor_diurno`/`valor_noturno` são campos do tipo
 * "number" no PocketBase, que NÃO suporta null: confirmado empiricamente
 * (create() com valor_diurno:null / valor_noturno:null persiste os dois
 * como 0 — não como null, não como string vazia). O formulário "Nova
 * Alocação" (VinculoModal em CuidadoraFormModal.jsx) converte campo vazio
 * em `null` antes de montar o payload (`num('') === null`) e declara o
 * próprio contrato na tela: "Se diurno/noturno ficarem vazios, usa-se o
 * Valor Plantão para ambos os turnos." Logo, uma vez persistido, 0 é
 * INDISTINGUÍVEL de "campo deixado em branco" — não existe hoje nenhum
 * caminho pelo qual o usuário grave um R$0,00 específico de turno que seja
 * diferente de "não configurei este turno". Tratar 0 como "configurado"
 * (comportamento anterior) fazia o custo do plantão virar R$0 sempre que
 * Diurno/Noturno não fosse preenchido — a causa raiz do ALOC-CUSTO-001.
 * Por isso 0 entra no mesmo grupo de undefined/null/'' para efeito de
 * fallback. O comportamento de `valor_plantao` (a variável `base`) NÃO
 * muda: continua aceitando 0 como valor final válido — esse campo não faz
 * parte do escopo do bug reportado, e alterá-lo seria uma mudança
 * estrutural adicional não solicitada.
 */
export function custoDoVinculo(vinculo, turno = 'diurno') {
  if (!vinculo) return null;
  const especifico = turno === 'noturno' ? vinculo.valor_noturno : vinculo.valor_diurno;
  const especificoConfigurado = especifico != null && especifico !== '' && Number(especifico) !== 0;
  const base = especificoConfigurado ? especifico : vinculo.valor_plantao;
  if (base == null || base === '') return null;
  const encargos = vinculo.percentual_encargos || 0;
  return Number(base) * (1 + encargos / 100);
}

/**
 * FIN-009c: Resolve o custo de um turno — usa o vínculo se ele definir
 * valor; caso contrário, cai no valor-base do cadastro (calcCustoCuidadora).
 * Fonte ÚNICA de "quanto custa este turno desta cuidadora" — usada por
 * Escalas, Workflow, Pagamentos e Financeiro.
 *
 * TASK-PAG-002: internamente delega para `resolverCustoPlantaoDetalhado`
 * (não duplica a árvore de decisão) — assinatura e valor de retorno
 * inalterados, para não impactar nenhum consumidor existente.
 */
export function resolverCustoPlantao({ vinculo, cuidadora, turno = 'diurno' }) {
  const resultado = resolverCustoPlantaoDetalhado({ vinculo, cuidadora, turno });
  return resultado.sucesso ? resultado.valor : 0;
}

/**
 * FIN-009f (TASK-PAG-002): versão detalhada de `resolverCustoPlantao` —
 * informa também a ORIGEM do valor (`vinculo` | `cadastro`) e, quando nem
 * vínculo nem cadastro-base têm valor configurado, retorna um erro
 * padronizado (`FE006`) em vez de um R$ 0 indistinguível de "custo
 * realmente zero". Não altera `resolverCustoPlantao()` (que continua
 * retornando só o número) — é a base para consumidores futuros
 * (Pagamentos/Competências) que precisarem saber POR QUE um valor é zero.
 * O comportamento visual das telas atuais não muda: nenhuma tela hoje
 * consome esta função.
 *
 * @returns {{sucesso:true, valor:number, detalhes:{origem:'vinculo'|'cadastro'}} |
 *           {sucesso:false, valor:null, erro:{codigo:'FE006', mensagem}}}
 */
export function resolverCustoPlantaoDetalhado({ vinculo, cuidadora, turno = 'diurno' }) {
  const doVinculo = custoDoVinculo(vinculo, turno);
  if (doVinculo != null) {
    return resultadoSucesso('resolverCustoPlantaoDetalhado', doVinculo, { origem: 'vinculo', vinculo });
  }
  const valorTurnoCadastro = turno === 'noturno' ? cuidadora?.valor_noturno : cuidadora?.valor_diurno;
  if (valorTurnoCadastro != null && valorTurnoCadastro !== '' && Number(valorTurnoCadastro) > 0) {
    const encargos = toNum(cuidadora?.percentual_encargos);
    return resultadoSucesso('resolverCustoPlantaoDetalhado', Number(valorTurnoCadastro) * (1 + encargos / 100), { origem: 'cadastro_turno' });
  }
  const doCadastro = calcCustoCuidadora(cuidadora);
  if (doCadastro > 0) {
    return resultadoSucesso('resolverCustoPlantaoDetalhado', doCadastro, { origem: 'cadastro' });
  }
  return resultadoErro(
    'resolverCustoPlantaoDetalhado',
    CODIGOS_FE.FE006,
    'Remuneração não configurada: sem vínculo válido e sem valor no cadastro-base da cuidadora.',
    [criarObservacao(CODIGOS_FE.FE006, cuidadora?.id ? `cuidadora=${cuidadora.id}` : 'cuidadora não informada')],
  );
}

/**
 * FIN-009d: Encontra o vínculo aplicável (profissional + paciente) numa
 * lista já carregada. Retorna null se não houver vínculo elegível.
 *
 * TASK-PAG-002: adaptador fino sobre `resolverVinculoAtivo` — assinatura e
 * tipo de retorno (vínculo ou `null`) preservados, para não exigir mudanças
 * em Escala/Workflow/Atendimento. Quando há duplicidade (múltiplos vínculos
 * elegíveis simultâneos), não escolhe mais silenciosamente o mais recente —
 * registra um aviso e retorna `null` (o mesmo efeito de "sem vínculo", que já
 * fazia o chamador recorrer ao cadastro-base). Quem precisar tratar a
 * duplicidade explicitamente deve chamar `resolverVinculoAtivo` diretamente.
 */
export function acharVinculo(vinculos, profissionalId, pacienteId) {
  const resultado = resolverVinculoAtivo(vinculos, profissionalId, pacienteId);
  if (!resultado.sucesso) {
    logAviso(`[acharVinculo] ${resultado.erro.mensagem}`);
    return null;
  }
  return resultado.valor;
}

/**
 * FIN-009e (TASK-PAG-002): resolução robusta de vínculo profissional×paciente —
 * mesma filosofia já adotada no comercialEngine (detectar inconsistência,
 * nunca corrigir automaticamente).
 *
 * Elegibilidade de um vínculo (todas as condições, em relação a `dataReferencia`):
 *   - `ativo === true` (vínculos inativos nunca são elegíveis, mesmo se não
 *     houver nenhum outro candidato — antes desta tarefa, a ausência de
 *     vínculo ativo caía num fallback para o vínculo inativo mais recente;
 *     isso deixa de ocorrer, por instrução explícita de TASK-PAG-002);
 *   - `data_inicio` inexistente ou já alcançada (não elegível antes de começar);
 *   - `data_fim` inexistente ou ainda não alcançada (não elegível após o fim).
 *
 * Se, após o filtro de elegibilidade, restar mais de um vínculo simultâneo
 * para o mesmo par profissional×paciente, é uma inconsistência de dado —
 * retorna erro (`FE007`) em vez de escolher.
 *
 * @param {Array} vinculos
 * @param {string} profissionalId
 * @param {string} pacienteId
 * @param {string|Date} [dataReferencia] — data para checar vigência (padrão:
 *   hoje). Consumidores que apuram um período específico (Pagamentos,
 *   Competências) devem passar a data do atendimento sendo resolvido, para
 *   fidelidade histórica em vez da data atual do sistema.
 * @returns {{sucesso:true, valor:object|null} | {sucesso:false, valor:null, erro:{codigo:'FE007', mensagem}}}
 */
export function resolverVinculoAtivo(vinculos, profissionalId, pacienteId, dataReferencia) {
  if (!Array.isArray(vinculos) || !profissionalId || !pacienteId) {
    return resultadoSucesso('resolverVinculoAtivo', null, { motivo: 'parametros_ausentes' });
  }

  const ref = dataReferencia ? String(dataReferencia).slice(0, 10) : new Date().toISOString().slice(0, 10);

  const candidatos = vinculos.filter(v => v.profissional_id === profissionalId && v.paciente_id === pacienteId);

  const elegiveis = candidatos.filter(v => {
    // Regra literal desta tarefa: elegível exige ativo === true. Campo `ativo`
    // é bool no schema de `profissional_clientes` (sempre true/false, nunca
    // ausente) — equivalente na prática ao antigo filtro `!== false`.
    if (v.ativo !== true) return false;
    const inicio = v.data_inicio ? String(v.data_inicio).slice(0, 10) : null;
    if (inicio && inicio > ref) return false; // ainda não começou
    const fim = v.data_fim ? String(v.data_fim).slice(0, 10) : null;
    if (fim && fim < ref) return false; // já encerrado
    return true;
  });

  if (elegiveis.length > 1) {
    return resultadoErro(
      'resolverVinculoAtivo',
      CODIGOS_FE.FE007,
      `${elegiveis.length} vínculos ativos simultâneos para profissional=${profissionalId}, paciente=${pacienteId} em ${ref}.`,
      [criarObservacao(CODIGOS_FE.FE007, `vinculos=${elegiveis.map(v => v.id).join(',')}`)],
    );
  }

  return resultadoSucesso('resolverVinculoAtivo', elegiveis[0] || null);
}

/**
 * FIN-010: Saldo a pagar = totalAtendimentos - totalAdiantado - totalPago.
 * Normalizado para 0 (nunca negativo).
 *
 * @param {number} totalAtendimentos — valor total dos plantões do mês
 * @param {number} totalAdiantado
 * @param {number} totalPago
 */
export const calcSaldoPagar = (totalAtendimentos, totalAdiantado = 0, totalPago = 0) =>
  normalizarSaldo(toNum(totalAtendimentos) - toNum(totalAdiantado) - toNum(totalPago));

/**
 * FIN-011: Status de pagamento derivado do saldo.
 * @param {number} saldoPagar
 * @param {number} totalPago
 * @returns {'pendente'|'parcial'|'pago'}
 */
export const calcStatusPagamento = (saldoPagar, totalPago) => {
  const saldo = toNum(saldoPagar);
  const pago  = toNum(totalPago);
  if (saldo > 0 && pago === 0) return 'pendente';
  if (saldo > 0 && pago > 0)  return 'parcial';
  return 'pago';
};

/**
 * FIN-035 (PAG-SALDO-001, GL-003 Fase 2A — Opção A, 2026-08-22): novo saldo
 * a pagar calculado diretamente sobre um valor monetário JÁ persistido —
 * nunca sobre `total_atendimentos` (contagem de turnos, nunca dinheiro;
 * causa raiz confirmada na auditoria PAG-SALDO-001). Substitui, nos 3
 * pontos de escrita afetados (`usePagamentos.js#registrarPagamentoAvulso`,
 * `usePagamentos.js#recalculateParentPagamento`,
 * `financialEngine/index.js#recalcularPagamento`), a chamada indevida a
 * `calcSaldoPagar(total_atendimentos, ...)`.
 *
 * Dois modos de uso, ambos cobertos pela mesma fórmula (base - subtraído,
 * piso zero):
 *   - Incremental (um pagamento avulso agora): `saldoAtual` = `saldo_pagar`
 *     já persistido no registro; `valorSubtraido` = valor pago agora.
 *   - Recomputo total (a partir do somatório de `historico_pagamentos`):
 *     `saldoAtual` = "total devido" invariante, reconstruído como
 *     `saldo_pagar_atual + total_pago_atual` (lido ANTES de sobrescrever
 *     `total_pago`); `valorSubtraido` = novo `total_pago` recomputado do
 *     zero. Esse invariante (`saldo_pagar + total_pago` nunca muda entre
 *     recomputos, só a distribuição entre os dois campos) é o que permite
 *     recalcular sem depender de nenhum campo monetário novo — mantendo
 *     esta correção sem alteração de schema (Opção A). A reconstrução
 *     definitiva e persistida do valor total apurado é a Opção B,
 *     deliberadamente não implementada nesta fase.
 *
 * @param {number} saldoAtual — saldo monetário já persistido, nunca uma contagem
 * @param {number} valorSubtraido
 */
export const calcularNovoSaldoPagamento = (saldoAtual, valorSubtraido) =>
  normalizarSaldo(toNum(saldoAtual) - toNum(valorSubtraido));

/**
 * FIN-026: A receber pelo profissional após descontar adiantamento.
 * @param {number} salarioAtendimentos
 * @param {number} valorAdiantamento
 */
export const calcAReceberAdiantamento = (salarioAtendimentos, valorAdiantamento = 0) =>
  toNum(salarioAtendimentos) - toNum(valorAdiantamento);

/**
 * FIN-027: Salário calculado por shifts de uma semana.
 * @param {number} shifts — quantidade de turnos trabalhados
 * @param {number} valorDiario — valor por turno
 */
export const calcSalarioPorShifts = (shifts, valorDiario) =>
  toNum(shifts) * toNum(valorDiario);

// ─── MARGEM / RESULTADO ───────────────────────────────────────────────────────

/**
 * FIN-003 + FIN-004: Margem bruta em valor e percentual.
 * @param {number} receitaBruta
 * @param {number} custoTotal
 */
export const calcMargemBruta = (receitaBruta, custoTotal) => {
  const valor      = toNum(receitaBruta) - toNum(custoTotal);
  const percentual = calcPercentual(valor, toNum(receitaBruta));
  return { valor, percentual };
};

/**
 * FIN-005 + FIN-006: Lucro líquido = margem bruta - despesas operacionais.
 * @param {number} margemBruta
 * @param {number} despesasTotal
 * @param {number} receitaBruta — para cálculo do percentual
 */
export const calcLucroLiquido = (margemBruta, despesasTotal, receitaBruta) => {
  const valor      = toNum(margemBruta) - toNum(despesasTotal);
  const percentual = calcPercentual(valor, toNum(receitaBruta));
  return { valor, percentual };
};

/**
 * EBITDA simplificado para Home Care:
 * EBITDA = margemBruta - despesas_administrativas
 * (sem depreciação/amortização significativas em serviços)
 * @param {number} receitaBruta
 * @param {number} custoTotal — custos diretos (cuidadoras)
 * @param {number} despesasAdmin — despesas operacionais (aluguel, etc.)
 */
export const calcEBITDA = (receitaBruta, custoTotal, despesasAdmin = 0) => {
  const margem     = toNum(receitaBruta) - toNum(custoTotal);
  const valor      = margem - toNum(despesasAdmin);
  const percentual = calcPercentual(valor, toNum(receitaBruta));
  return { valor, percentual, margem };
};

/**
 * FIN-028: Impostos estimados.
 * Usa alíquota configurável — padrão 15% se não informada (com warning).
 * @param {number} receitaBruta
 * @param {number} aliquota — percentual (ex: 15 para 15%). Default: 15.
 * @returns {{ valor: number, aliquota: number, observacoes: FinancialObservacao[] }}
 */
export const calcImpostosEstimados = (receitaBruta, aliquota = null) => {
  const observacoes = [];
  let aliq = toNum(aliquota);

  if (aliq <= 0 || aliquota == null) {
    aliq = 15; // hardcoded fallback
    observacoes.push(criarObservacao(CODIGOS_FE.FEW002, 'Alíquota não configurada — usando 15% como estimativa'));
    logAviso('Alíquota de imposto usando fallback 15%', { fonte: 'calcImpostosEstimados' });
  }

  return {
    valor: toNum(receitaBruta) * (aliq / 100),
    aliquota: aliq,
    observacoes,
  };
};

/**
 * FIN-029: Margem por paciente.
 * @param {number} faturamento
 * @param {number} custo
 */
export const calcMargemPorPaciente = (faturamento, custo) => {
  const margem         = toNum(faturamento) - toNum(custo);
  const margemPercent  = calcPercentual(margem, toNum(faturamento));
  return { margem, margemPercent, lucro: margem };
};

/**
 * FIN-030 + FIN-031: Margem por cuidadora.
 * faturamentoGerado = faturamento / divisor (2 se diurno+noturno diferentes)
 * @param {number} faturamentoGerado
 * @param {number} custo
 */
export const calcMargemPorCuidadora = (faturamentoGerado, custo) => {
  const margem        = toNum(faturamentoGerado) - toNum(custo);
  const margemPercent = calcPercentual(margem, toNum(faturamentoGerado));
  return { margem, margemPercent, lucro: margem };
};

// ─── FLUXO DE CAIXA ──────────────────────────────────────────────────────────

/**
 * FIN-018 a FIN-024: Calcula fluxo de caixa para um período (mês, por
 * convenção, mas o contrato é agnóstico ao tamanho do período).
 *
 * TASK-FIN-026: as 4 listas chegam SEMPRE já pré-filtradas pelo período pelo
 * chamador (mesmo contrato uniforme para as 4 fontes — antes, apenas
 * adiantamentos/despesas já vinham pré-filtrados, e recebimentos/pagamentos
 * eram filtrados aqui dentro por `mes === mesKey`, o campo legado "MM/yyyy").
 * Essa função NUNCA mais lê o campo `mes` de um registro — `mesKey`/
 * `mesLabel` são apenas a chave/rótulo de agrupamento para exibição,
 * fornecidos pelo chamador, não um predicado de filtro. Nenhum cálculo
 * financeiro novo — apenas soma de campos já persistidos.
 *
 * @param {{ total_recebido?, valor_receber? }[]} recebimentos — já filtrados pelo período
 * @param {{ total_pago? }[]} pagamentos — já filtrados pelo período
 * @param {{ valor_adiantamento? }[]} adiantamentos — já filtrados pelo período
 * @param {{ valor? }[]} despesas — já filtradas pelo período
 * @param {string} mesKey — chave de agrupamento para exibição (ex.: 'MM/YYYY')
 * @param {string} mesLabel — label para exibição
 */
export const calcFluxoCaixaMes = (recebimentos, pagamentos, adiantamentos, despesas, mesKey, mesLabel) => {
  // FIN-018 (recebimentos já filtrados pelo período — ver JSDoc)
  const entradas = recebimentos
    .reduce((sum, r) => sum + toNum(r.total_recebido), 0);

  // FIN-019
  const entradasPrevisto = recebimentos
    .reduce((sum, r) => sum + toNum(r.valor_receber), 0);

  // FIN-020 (pagamentos já filtrados pelo período — ver JSDoc)
  const saidasPagamentos = pagamentos
    .reduce((sum, p) => sum + toNum(p.total_pago), 0);

  // FIN-021 (adiantamentos já filtrados)
  const saidasAdiantamentos = adiantamentos
    .reduce((sum, a) => sum + toNum(a.valor_adiantamento), 0);

  // FIN-022 (despesas já filtradas)
  const saidasDespesas = despesas
    .reduce((sum, d) => sum + toNum(d.valor), 0);

  // FIN-023
  const saidas = saidasPagamentos + saidasAdiantamentos + saidasDespesas;

  // FIN-024
  const saldo = entradas - saidas;

  return {
    month: mesLabel,
    mesKey,
    entradas,
    entradasPrevisto,
    saidasPagamentos,
    saidasAdiantamentos,
    saidasDespesas,
    saidas,
    saldo,
  };
};

/**
 * FIN-025: Acumulado do fluxo de caixa sobre uma série mensal.
 * @param {Array<{saldo: number}>} serie
 */
export const calcFluxoCaixaAcumulado = (serie = []) => {
  let acc = 0;
  return serie.map(m => {
    acc += toNum(m.saldo);
    return { ...m, acumulado: acc };
  });
};

// ─── KPIs DERIVADOS ───────────────────────────────────────────────────────────

/**
 * FIN-033 + FIN-034: Indicadores derivados de receita.
 * @param {number} receitaBruta
 * @param {number} numPacientes
 * @param {number} numAtendimentos
 */
export const calcIndicadoresReceita = (receitaBruta, numPacientes, numAtendimentos) => ({
  ticketMedio:          safeDivide(toNum(receitaBruta), toNum(numPacientes)),
  receitaPorAtendimento: safeDivide(toNum(receitaBruta), toNum(numAtendimentos)),
});

/**
 * FIN-007 + FIN-008: Saldos totais em aberto.
 * @param {{ saldo_receber?: number }[]} recebimentosPendentes
 * @param {{ saldo_pagar?: number }[]} pagamentosPendentes
 */
export const calcSaldosAberto = (recebimentosPendentes = [], pagamentosPendentes = []) => ({
  totalAReceber: recebimentosPendentes.reduce((sum, r) => sum + toNum(r.saldo_receber), 0),
  totalAPagar:   pagamentosPendentes.reduce((sum, p) => sum + toNum(p.saldo_pagar), 0),
});

/**
 * FIN-032: Margem mensal percentual (para gráfico).
 * @param {number} receita
 * @param {number} custo
 */
export const calcMargemMensalPercent = (receita, custo) =>
  calcPercentual(toNum(receita) - toNum(custo), toNum(receita));

/**
 * KPIs completos do período — agrega os cálculos fundamentais.
 * Equivalente ao calculateKPIs do useFinancialAnalysis.
 * @param {Array} atendimentos
 * @param {number} despesasTotal
 * @param {number} aliquotaImposto
 */
export const calcKPIsPeriodo = (atendimentos = [], despesasTotal = 0, aliquotaImposto = null) => {
  const receitaBruta  = calcReceitaBruta(atendimentos);
  const custoTotal    = calcCustoTotalAtendimentos(atendimentos);
  const margem        = calcMargemBruta(receitaBruta, custoTotal);
  const lucro         = calcLucroLiquido(margem.valor, despesasTotal, receitaBruta);
  const ebitda        = calcEBITDA(receitaBruta, custoTotal, despesasTotal);
  const impostos      = calcImpostosEstimados(receitaBruta, aliquotaImposto);

  return {
    receitaBruta,
    custoTotal,
    margemBruta:          margem.valor,
    margemBrutaPercent:   margem.percentual,
    despesasTotal:        toNum(despesasTotal),
    lucroLiquido:         lucro.valor,
    lucroLiquidoPercent:  lucro.percentual,
    ebitda:               ebitda.valor,
    ebitdaPercent:        ebitda.percentual,
    impostosEstimados:    impostos.valor,
    aliquotaImposto:      impostos.aliquota,
    observacoes:          impostos.observacoes,
  };
};
