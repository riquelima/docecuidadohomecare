/**
 * competenciaApuracao
 * TASK-FIN-022 (EPIC-FIN Fase 3) — apuração financeira de uma Competência.
 *
 * Responsabilidade EXCLUSIVA: transformar a lista de atendimentos ELEGÍVEIS
 * (já resolvida por `competenciaResolver` — TASK-FIN-021, nunca refeita aqui)
 * em um resultado financeiro consolidado, em memória. Não persiste nada, não
 * gera snapshot, não fecha a Competência, não altera Workflow.
 *
 * Pureza: sem IO, sem PocketBase, sem React. Todo dado dependente de IO
 * (configuração comercial resolvida por paciente via financeiroAdapter,
 * vínculos e cadastro de cuidadoras) chega já resolvido via `contexto` —
 * quem resolve é `competenciaApuracaoService.js`, seguindo o mesmo padrão
 * "pré-resolver, manter síncrono" já usado em workflowExecutor (TASK-FIN-005).
 *
 * Reaproveita (não duplica) regras já consolidadas:
 *   - `faturamentoDiarioPaciente` (escalaShared/financialEngine) — única
 *     fórmula de faturamento diário por paciente, já usada por
 *     Workflow/AtendimentoFormModal.
 *   - `resolverVinculoAtivo`/`resolverCustoPlantao` (financialEngine,
 *     TASK-PAG-002/003) — única cadeia oficial de custo de cuidadora.
 *   - `TIPOS_COMPETENCIA` (competenciaEngine, EPIC-FIN-003).
 *
 * Convenção "snapshot-first": cada atendimento elegível já carrega, na
 * grande maioria dos casos, o valor calculado no momento de sua criação
 * (`faturamento`, `valor_pago_diurno`, `valor_pago_noturno`). A apuração
 * prioriza esse snapshot — o mesmo padrão já usado em usePagamentos.js/
 * useRelatorios.js (TASK-PAG-003) — e só recalcula quando ausente, para que
 * o total da Competência nunca divirja do que Pagamentos/Relatórios já
 * mostram para os mesmos atendimentos.
 */

import { resolverVinculoAtivo, resolverCustoPlantao } from '@/lib/financialEngine';
import { faturamentoDiarioPaciente, ehFaturamentoFixoPorPeriodo, faturamentoFixoNoPeriodo } from '@/lib/escalaShared';
import { TIPOS_COMPETENCIA } from '@/lib/competenciaEngine';

const _round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

// GL-002-R1 (P0 GL002-FIN-001) — distribui um TOTAL fixo de período entre os
// atendimentos elegíveis do paciente, com reconciliação EXATA em centavos
// (Σ dos detalhes == total). Necessário porque `competenciaSnapshot.
// validarSnapshot` exige que a soma dos valores individuais congelados bata
// com o `totalBruto`. Cada detalhe continua mapeando um `atendimentoId` real
// (rastreabilidade), mas agora representa a FRAÇÃO daquele atendimento no
// valor fixo contratado — não uma taxa diária somada cegamente.
function _ratearPeriodoNosAtendimentos(total, atendimentos) {
  const n = atendimentos.length;
  if (n === 0) return [];
  const totalCent = Math.round((Number(total) || 0) * 100);
  const baseCent = Math.trunc(totalCent / n);
  const resto = totalCent - baseCent * n; // centavos residuais, distribuídos nos primeiros
  return atendimentos.map((a, i) => {
    const cent = baseCent + (i < resto ? 1 : 0);
    return {
      atendimentoId: a.id,
      data: a.data,
      valor: cent / 100,
      origem: 'fixo_periodo',
    };
  });
}

// ─── Cálculo por atendimento (privado — usado apenas pelas funções públicas) ──

/**
 * Valor de faturamento de UM atendimento. Snapshot-first: usa
 * `atendimento.faturamento` quando presente; caso ausente, recalcula via
 * `faturamentoDiarioPaciente` usando a configuração comercial JÁ RESOLVIDA
 * (financeiroAdapter, pré-resolvida pelo service) — nunca lê campos legados
 * do paciente diretamente aqui.
 *
 * Limitação herdada e documentada (não introduzida por esta tarefa): a
 * configuração resolvida via financeiroAdapter/comercialEngine reflete a
 * vigência de HOJE, não a data histórica do atendimento (mesmo achado já
 * relatado em TASK-FIN-021). Afeta apenas o caminho de fallback — a
 * esmagadora maioria dos atendimentos já tem snapshot.
 */
function _valorFaturamentoAtendimento(atendimento, pacientesFatPorId) {
  if (atendimento.faturamento != null && atendimento.faturamento > 0) {
    return { valor: atendimento.faturamento, origem: 'snapshot' };
  }

  const pacienteFat = pacientesFatPorId?.get(atendimento.paciente_id);
  if (!pacienteFat) {
    return { valor: 0, origem: 'indisponivel' };
  }

  const dataStr = String(atendimento.data).slice(0, 10);
  const dateObj = new Date(`${dataStr}T12:00:00`);
  const temDiurno  = !!atendimento.cuidadora_diurno_id;
  const temNoturno = !!atendimento.cuidadora_noturno_id;

  const valor = faturamentoDiarioPaciente(pacienteFat, dateObj, {
    temDiurno,
    temNoturno,
    is24x24: temDiurno && temNoturno,
  });

  // GL-002-R1 (GL002-FIN-002) — R$ 0 NÃO SILENCIOSO. Um turno EFETIVAMENTE
  // coberto (tem cuidadora) que recalcula para 0 é sempre uma lacuna de
  // configuração (ex.: modalidade `por_hora` sem `valor_hora`, `por_diaria`
  // sem `valor_diario`) — nunca um zero legítimo. Marca a origem como
  // `valor_indisponivel` para que o problema fique VISÍVEL no snapshot/
  // detalhes (e reconciliável), em vez de virar um recebimento R$ 0,00
  // silencioso. NÃO inventa valor (§5): o valor continua 0; quem decide entre
  // "excluir" e "faturar 0 e sinalizar" é regra de negócio (preservado o
  // comportamento de faturar 0, agora sinalizado; a Saúde do Sistema também
  // detecta via o check `recebimentos_valor_zero`). Turno SEM cuidadora que
  // dá 0 é legítimo (nada trabalhado) — não é sinalizado.
  if ((valor === 0 || valor == null) && (temDiurno || temNoturno)) {
    return { valor: 0, origem: 'valor_indisponivel' };
  }

  return { valor, origem: 'recalculado' };
}

/**
 * Valor de custo de UM turno (diurno OU noturno) de um atendimento, para uma
 * cuidadora específica. Snapshot-first: usa `valor_pago_diurno`/
 * `valor_pago_noturno` quando presente; caso ausente, recalcula via a cadeia
 * oficial `resolverVinculoAtivo` → `resolverCustoPlantao` (TASK-PAG-002/003)
 * — nunca uma regra nova.
 */
function _valorCustoTurno(atendimento, turno, cuidadoraId, vinculos, cuidadorasPorId) {
  const snapshot = turno === 'diurno' ? atendimento.valor_pago_diurno : atendimento.valor_pago_noturno;
  if (snapshot != null && snapshot > 0) {
    return { valor: snapshot, origem: 'snapshot' };
  }

  const cuidadora = cuidadorasPorId?.get(cuidadoraId);
  if (!cuidadora) {
    return { valor: 0, origem: 'indisponivel' };
  }

  const vincResult = resolverVinculoAtivo(vinculos || [], cuidadoraId, atendimento.paciente_id, atendimento.data);
  const vinculo = vincResult.sucesso ? vincResult.valor : null;
  const valor = resolverCustoPlantao({ vinculo, cuidadora, turno });

  return { valor, origem: 'recalculado' };
}

// ─── API pública ──────────────────────────────────────────────────────────────

/**
 * Apura o total de FATURAMENTO de um único paciente, a partir dos
 * atendimentos elegíveis que pertencem a ele.
 *
 * @param {string} pacienteId
 * @param {object[]} atendimentosDoPaciente
 * @param {{ pacientesFatPorId?: Map, pacientesPorId?: Map }} [contexto]
 */
export function apurarPaciente(pacienteId, atendimentosDoPaciente = [], contexto = {}) {
  const { pacientesFatPorId = new Map(), pacientesPorId = new Map(), periodo = null, dadosContratuaisPorPaciente = new Map() } = contexto;
  const _contratuais = dadosContratuaisPorPaciente.get(pacienteId) || null;

  const paciente = pacientesPorId.get(pacienteId);
  const pacienteFat = pacientesFatPorId.get(pacienteId) || null;

  // GL-002-R1 (P0 GL002-FIN-001) — FIXO POR PERÍODO. Quando a configuração
  // comercial JÁ RESOLVIDA (pacientesFatPorId, fonte de verdade da modalidade)
  // indica cobrança fixa por período (mensal/quinzenal/semanal) E o período da
  // Competência é conhecido, o total do paciente é o VALOR CONTRATADO do
  // período (`faturamentoFixoNoPeriodo` — soma a taxa diária sobre os DIAS DA
  // GRADE do período, nunca sobre a quantidade de atendimentos). A modalidade
  // NUNCA é inferida pela presença/ausência de snapshot (§6): sem config
  // resolvida (`pacienteFat` nulo — ex.: chamadas de teste unitário do
  // primitivo), cai no caminho de acumulação por atendimento abaixo, intacto.
  if (pacienteFat && periodo && ehFaturamentoFixoPorPeriodo(pacienteFat)) {
    const totalFixo = faturamentoFixoNoPeriodo(pacienteFat, periodo.inicio, periodo.fim);
    if (totalFixo != null) {
      return {
        pacienteId,
        nome: (paciente || pacienteFat)?.nome || null,
        quantidadeAtendimentos: atendimentosDoPaciente.length,
        totalBruto: _round2(totalFixo),
        modalidade: 'fixo_periodo',
        // GL-002-R1 (GL002-FIN-003): contrato + vencimento congelados p/ o Recebimento.
        contratoId: _contratuais?.contratoId || null,
        dataVencimento: _contratuais?.dataVencimento || null,
        detalhes: _ratearPeriodoNosAtendimentos(_round2(totalFixo), atendimentosDoPaciente),
      };
    }
  }

  // Modalidades por unidade (por_plantao/por_hora/diario/…) e fallback sem
  // config resolvida: acumulação por atendimento, snapshot-first — inalterado.
  let totalBruto = 0;
  const detalhes = [];
  for (const atendimento of atendimentosDoPaciente) {
    const { valor, origem } = _valorFaturamentoAtendimento(atendimento, pacientesFatPorId);
    totalBruto += valor;
    detalhes.push({ atendimentoId: atendimento.id, data: atendimento.data, valor: _round2(valor), origem });
  }

  return {
    pacienteId,
    nome: paciente?.nome || null,
    quantidadeAtendimentos: atendimentosDoPaciente.length,
    totalBruto: _round2(totalBruto),
    // GL-002-R1 (GL002-FIN-003): contrato + vencimento congelados p/ o Recebimento.
    contratoId: _contratuais?.contratoId || null,
    dataVencimento: _contratuais?.dataVencimento || null,
    detalhes,
  };
}

/**
 * Apura o total de PAGAMENTO de um único profissional, a partir dos
 * atendimentos elegíveis em que ele atuou (diurno e/ou noturno).
 *
 * @param {string} profissionalId
 * @param {object[]} atendimentosDoProfissional
 * @param {{ vinculos?: object[], cuidadorasPorId?: Map }} [contexto]
 */
export function apurarProfissional(profissionalId, atendimentosDoProfissional = [], contexto = {}) {
  const { vinculos = [], cuidadorasPorId = new Map() } = contexto;

  // AUDITORIA PÓS-CORREÇÕES (19/08/2026) — achado técnico objetivo, corrigido
  // autonomamente: regra de negócio já existente e não-negociável do projeto
  // ("um plantão real = Cuidadora + Data + Turno"; financeiro não pode gerar
  // pagamento duplicado) não estava sendo aplicada aqui. Se dois atendimentos
  // ELEGÍVEIS (ex.: um registro por paciente) compartilham a mesma Cuidadora
  // + Data + Turno — o mesmo plantão físico real, só que gravado em mais de
  // um documento `atendimentos` — este loop somava o custo do turno uma vez
  // POR ATENDIMENTO, pagando o mesmo plantão mais de uma vez. Reproduzido em
  // auditoria: 2 atendimentos (pacientes distintos), mesma cuidadora/data/
  // turno → total pago dobrava. Correção: o custo do turno só entra em
  // `total` na PRIMEIRA vez que a chave (data+turno) aparece para este
  // profissional; ocorrências seguintes da mesma chave continuam listadas em
  // `detalhes` (auditoria/rastreabilidade — nenhum atendimento desaparece),
  // marcadas `duplicadoPlantao: true`, mas não somadas de novo. `detalhes`/
  // `quantidadeTurnos` permanecem com a contagem bruta de atendimentos (não
  // de plantões) — nenhum consumidor externo usa esses dois campos para
  // cálculo monetário (apenas `total` alimenta `saldo_pagar` em
  // competenciaGeracaoFinanceira/montarPagamentos); só `total` precisava da
  // deduplicação por plantão.
  const plantoesPagosPorChave = new Set(); // chave: `${data}::${turno}`

  let total = 0;
  const detalhes = [];
  for (const atendimento of atendimentosDoProfissional) {
    const turnos = [];
    if (atendimento.cuidadora_diurno_id === profissionalId)  turnos.push('diurno');
    if (atendimento.cuidadora_noturno_id === profissionalId) turnos.push('noturno');

    for (const turno of turnos) {
      const { valor, origem } = _valorCustoTurno(atendimento, turno, profissionalId, vinculos, cuidadorasPorId);
      const dataStr = String(atendimento.data).slice(0, 10);
      const chavePlantao = `${dataStr}::${turno}`;
      const duplicadoPlantao = plantoesPagosPorChave.has(chavePlantao);

      if (!duplicadoPlantao) {
        plantoesPagosPorChave.add(chavePlantao);
        total += valor;
      }

      detalhes.push({
        atendimentoId: atendimento.id,
        data: atendimento.data,
        turno,
        valor: _round2(valor),
        origem,
        ...(duplicadoPlantao ? { duplicadoPlantao: true } : {}),
      });
    }
  }

  const cuidadora = cuidadorasPorId.get(profissionalId);

  return {
    profissionalId,
    nome: cuidadora?.nome || null,
    quantidadeTurnos: detalhes.length,
    total: _round2(total),
    detalhes,
  };
}

/**
 * Gera os indicadores agregados da apuração — nunca soma valores monetários,
 * apenas contagens.
 */
export function gerarResumo(competencia, atendimentosElegiveis = [], extras = {}) {
  const pacienteIds = new Set(atendimentosElegiveis.map(a => a.paciente_id).filter(Boolean));
  const profissionalIds = new Set();
  atendimentosElegiveis.forEach(a => {
    if (a.cuidadora_diurno_id)  profissionalIds.add(a.cuidadora_diurno_id);
    if (a.cuidadora_noturno_id) profissionalIds.add(a.cuidadora_noturno_id);
  });

  return {
    quantidadeAtendimentos:   atendimentosElegiveis.length,
    quantidadePacientes:      extras.pacientes      ? extras.pacientes.length      : pacienteIds.size,
    quantidadeProfissionais:  extras.profissionais  ? extras.profissionais.length  : profissionalIds.size,
  };
}

/**
 * Apura financeiramente uma Competência — ÚNICO ponto de entrada oficial.
 * Consome exclusivamente `atendimentosElegiveis` (retornado por
 * `competenciaResolver`/`competenciaResolverService`, TASK-FIN-021) — não
 * refaz nenhuma seleção. Despacha por `competencia.tipo`: FATURAMENTO agrupa
 * por paciente; PAGAMENTO agrupa por profissional. O lado não aplicável ao
 * tipo é retornado como `null` (não `{..., total:0}`) para nunca ser
 * confundido com "apurado e igual a zero".
 *
 * @param {{id:string, tipo:string, data_inicio:string, data_fim:string}} competencia
 * @param {object[]} atendimentosElegiveis
 * @param {object} [contexto] — ver `apurarPaciente`/`apurarProfissional`
 * @returns {{
 *   competencia: object,
 *   faturamento: {pacientes:object[], totalBruto:number, totalLiquido:number} | null,
 *   pagamento:   {profissionais:object[], total:number} | null,
 *   indicadores: {quantidadeAtendimentos:number, quantidadePacientes:number, quantidadeProfissionais:number},
 * }}
 */
export function apurarCompetencia(competencia, atendimentosElegiveis = [], contexto = {}) {
  if (competencia?.tipo === TIPOS_COMPETENCIA.FATURAMENTO) {
    const porPaciente = new Map();
    for (const a of atendimentosElegiveis) {
      const lista = porPaciente.get(a.paciente_id) || [];
      lista.push(a);
      porPaciente.set(a.paciente_id, lista);
    }
    // GL-002-R1: injeta o período da Competência no contexto para que
    // `apurarPaciente` possa aplicar o total FIXO por período (P0 GL002-FIN-001).
    const contextoFaturamento = {
      ...contexto,
      periodo: { inicio: competencia?.data_inicio, fim: competencia?.data_fim },
    };
    const pacientes = [...porPaciente.entries()].map(([pacienteId, ats]) => apurarPaciente(pacienteId, ats, contextoFaturamento));
    const totalBruto = _round2(pacientes.reduce((soma, p) => soma + p.totalBruto, 0));
    // Fase 3 (TASK-FIN-022): sem impostos/deduções ainda — líquido = bruto.
    // Dedução de impostos/taxas é responsabilidade de uma fase futura
    // (fora deste escopo: esta Sprint não fecha nem gera fatura).
    const totalLiquido = totalBruto;

    return {
      competencia,
      faturamento: { pacientes, totalBruto, totalLiquido },
      pagamento: null,
      indicadores: gerarResumo(competencia, atendimentosElegiveis, { pacientes }),
    };
  }

  if (competencia?.tipo === TIPOS_COMPETENCIA.PAGAMENTO) {
    const porProfissional = new Map();
    for (const a of atendimentosElegiveis) {
      if (a.cuidadora_diurno_id) {
        const lista = porProfissional.get(a.cuidadora_diurno_id) || [];
        lista.push(a);
        porProfissional.set(a.cuidadora_diurno_id, lista);
      }
      if (a.cuidadora_noturno_id && a.cuidadora_noturno_id !== a.cuidadora_diurno_id) {
        const lista = porProfissional.get(a.cuidadora_noturno_id) || [];
        lista.push(a);
        porProfissional.set(a.cuidadora_noturno_id, lista);
      } else if (a.cuidadora_noturno_id && a.cuidadora_noturno_id === a.cuidadora_diurno_id) {
        // mesma cuidadora nos dois turnos do mesmo atendimento — já está na
        // lista pela entrada diurna; apurarProfissional soma os dois turnos.
      }
    }
    const profissionais = [...porProfissional.entries()].map(([profissionalId, ats]) => apurarProfissional(profissionalId, ats, contexto));
    const total = _round2(profissionais.reduce((soma, p) => soma + p.total, 0));

    return {
      competencia,
      faturamento: null,
      pagamento: { profissionais, total },
      indicadores: gerarResumo(competencia, atendimentosElegiveis, { profissionais }),
    };
  }

  return {
    competencia,
    faturamento: null,
    pagamento: null,
    indicadores: gerarResumo(competencia, atendimentosElegiveis, {}),
  };
}
