/**
 * pricingEngine/calculator.js
 * Regras oficiais de precificação comercial da Doce Cuidado (EPIC-COM-002).
 *
 * Módulo PURO — zero IO, zero PocketBase, zero React. Recebe apenas dados
 * objetivos (nunca componentes/estado de UI) e devolve números. Mesma
 * disciplina de pureza de comercialEngine/leitura.js, competenciaEngine,
 * financialEngine/calculator.js.
 *
 * Todas as constantes de regra ficam centralizadas aqui — nunca espalhadas
 * pelo código (por instrução explícita da epic).
 */

import { toNum } from './errorCodes.js';

// ─── Vocabulário oficial ──────────────────────────────────────────────────────

/**
 * NOTA (CORREÇÃO 20, 19/08/2026, auditoria BUG-E2E-020/ADR-D018): apesar do
 * nome (herdado da fase inicial da EPIC-COM-002, anterior à ADR-D002), este
 * `TIPOS_ATENDIMENTO` é um vocabulário 100% INTERNO do Pricing Engine — usado
 * só para calcular a quantidade de plantões/período de uma linha de proposta.
 * NÃO é, e nunca foi, o campo `tipo_atendimento` do domínio de Escala/Operação
 * (12 valores, ver `lib/modalidadeAtendimento.js`, migration 014). Os 7
 * valores abaixo (`doze_horas_diario`…`quantidade_personalizada`) são, na
 * prática, os MESMOS valores oficiais do campo `tipo_precificacao` das
 * collections `propostas`/`estudos_comerciais_simulacoes` (migrations 031/041)
 * — o nome da constante só nunca foi atualizado depois que a ADR-D002
 * renomeou o conceito para `tipo_precificacao` visando explicitamente separar
 * os dois vocabulários (reafirmado pela ADR-D018, `docs/governanca/
 * ADR_INDEX.md`, cláusula "Exceções: nenhuma"). Confirmado por auditoria de
 * código (grep) que nenhum arquivo deste diretório lê/escreve o campo real
 * `tipo_atendimento` — ver guarda automatizada em
 * `lib/__tests__/adr-d018-modalidade-precificacao-guard.test.js`. Renomear
 * esta constante para `TIPOS_PRECIFICACAO` é um refactor válido e de baixo
 * risco para uma correção futura dedicada (não feito aqui para não introduzir
 * mudança não solicitada num módulo com ~230+ testes fora do escopo desta
 * auditoria) — registrado como achado, não como bug funcional.
 */
export const TIPOS_ATENDIMENTO = Object.freeze({
  DOZE_HORAS_DIARIO:        'doze_horas_diario',
  VINTE_QUATRO_HORAS:       'vinte_quatro_horas',
  SEGUNDA_A_SEXTA:          'segunda_a_sexta',
  SEGUNDA_A_SABADO:         'segunda_a_sabado',
  FINAIS_DE_SEMANA:         'finais_de_semana',
  DIAS_PERSONALIZADOS:      'dias_personalizados',
  QUANTIDADE_PERSONALIZADA: 'quantidade_personalizada',
});

/** Periodicidade de faturamento da proposta. */
export const PERIODICIDADES = Object.freeze({
  MENSAL:    'mensal',
  QUINZENAL: 'quinzenal',
  SEMANAL:   'semanal',
});

/** Ciclo de cobrança (hoje, mesmo vocabulário de periodicidade — campos
 *  mantidos separados desde já para permitir que evoluam de forma
 *  independente no futuro, ex.: ciclo trimestral com periodicidade mensal). */
export const CICLOS = Object.freeze({
  MENSAL:    'mensal',
  QUINZENAL: 'quinzenal',
  SEMANAL:   'semanal',
});

/** Dias da semana — convenção JS `Date.getDay()` (0=domingo … 6=sábado). */
export const DIA_SEMANA = Object.freeze({
  DOMINGO: 0, SEGUNDA: 1, TERCA: 2, QUARTA: 3, QUINTA: 4, SEXTA: 5, SABADO: 6,
});

/**
 * Regras oficiais de quantidade de plantões — Doce Cuidado.
 * Únicas constantes de contagem fixa; nunca duplicar este número em outro
 * arquivo — sempre importar daqui.
 */
export const PLANTOES_POR_TIPO = Object.freeze({
  [TIPOS_ATENDIMENTO.DOZE_HORAS_DIARIO]:  31,
  [TIPOS_ATENDIMENTO.VINTE_QUATRO_HORAS]: 62,
  [TIPOS_ATENDIMENTO.SEGUNDA_A_SEXTA]:    22,
  [TIPOS_ATENDIMENTO.SEGUNDA_A_SABADO]:   27,
});

/** Rótulo legível de cada tipo de atendimento — para observações/memória. */
export const DESCRICAO_TIPO_ATENDIMENTO = Object.freeze({
  [TIPOS_ATENDIMENTO.DOZE_HORAS_DIARIO]:        '12 horas diário (31 plantões/mês)',
  [TIPOS_ATENDIMENTO.VINTE_QUATRO_HORAS]:       '24 horas (62 plantões/mês)',
  [TIPOS_ATENDIMENTO.SEGUNDA_A_SEXTA]:          'Segunda a sexta (22 plantões/mês)',
  [TIPOS_ATENDIMENTO.SEGUNDA_A_SABADO]:         'Segunda a sábado (27 plantões/mês)',
  [TIPOS_ATENDIMENTO.FINAIS_DE_SEMANA]:         'Finais de semana — quantidade real de sábados/domingos do período',
  [TIPOS_ATENDIMENTO.DIAS_PERSONALIZADOS]:      'Dias personalizados — quantidade efetiva de dias selecionados no período',
  [TIPOS_ATENDIMENTO.QUANTIDADE_PERSONALIZADA]: 'Quantidade personalizada — valor informado diretamente',
});

// ─── Contagem de dias em um período ──────────────────────────────────────────

/**
 * Conta quantos dias de um intervalo [dataInicio, dataFim] (inclusive) caem
 * em um conjunto de dias da semana. Usa meio-dia (T12:00:00) para evitar
 * off-by-one por fuso horário — mesmo cuidado já usado em
 * `escalaShared.faturamentoDiarioPaciente`/`formatters.formatDate`.
 *
 * @param {string} dataInicio — 'YYYY-MM-DD'
 * @param {string} dataFim    — 'YYYY-MM-DD'
 * @param {number[]} diasSemanaAlvo — valores de DIA_SEMANA
 * @returns {number}
 */
export function contarDiasPorSemanaNoPeriodo(dataInicio, dataFim, diasSemanaAlvo = []) {
  const alvo = new Set(diasSemanaAlvo);
  const inicio = new Date(`${String(dataInicio).slice(0, 10)}T12:00:00`);
  const fim    = new Date(`${String(dataFim).slice(0, 10)}T12:00:00`);
  if (isNaN(inicio.getTime()) || isNaN(fim.getTime()) || fim < inicio) return 0;

  let contagem = 0;
  const cursor = new Date(inicio);
  while (cursor <= fim) {
    if (alvo.has(cursor.getDay())) contagem++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return contagem;
}

// ─── Quantidade de plantões (regra central) ──────────────────────────────────

/**
 * Calcula a quantidade de plantões conforme o tipo de atendimento — única
 * implementação oficial desta regra em todo o sistema.
 *
 * @param {{ tipoAtendimento, dataInicio?, dataFim?, diasSelecionados?, quantidadePersonalizada? }} entrada
 * @returns {{ ok:true, valor:number } | { ok:false, codigo:string }}
 */
export function calcularQuantidadePlantoes(entrada = {}) {
  const { tipoAtendimento, dataInicio, dataFim, diasSelecionados, quantidadePersonalizada } = entrada;

  switch (tipoAtendimento) {
    case TIPOS_ATENDIMENTO.DOZE_HORAS_DIARIO:
    case TIPOS_ATENDIMENTO.VINTE_QUATRO_HORAS:
    case TIPOS_ATENDIMENTO.SEGUNDA_A_SEXTA:
    case TIPOS_ATENDIMENTO.SEGUNDA_A_SABADO:
      return { ok: true, valor: PLANTOES_POR_TIPO[tipoAtendimento] };

    case TIPOS_ATENDIMENTO.FINAIS_DE_SEMANA:
      return { ok: true, valor: contarDiasPorSemanaNoPeriodo(dataInicio, dataFim, [DIA_SEMANA.SABADO, DIA_SEMANA.DOMINGO]) };

    case TIPOS_ATENDIMENTO.DIAS_PERSONALIZADOS:
      return { ok: true, valor: contarDiasPorSemanaNoPeriodo(dataInicio, dataFim, diasSelecionados) };

    case TIPOS_ATENDIMENTO.QUANTIDADE_PERSONALIZADA:
      return { ok: true, valor: toNum(quantidadePersonalizada) };

    default:
      return { ok: false, codigo: 'PE003' };
  }
}

// ─── Valores derivados ────────────────────────────────────────────────────────

/** Valor mensal = valor do plantão × quantidade de plantões. Única fórmula oficial. */
export function calcularValorMensal(valorPlantao, quantidadePlantoes) {
  return toNum(valorPlantao) * toNum(quantidadePlantoes);
}

/**
 * Valor do plantão a partir de um "valor mensal fechado" já negociado —
 * inversa de `calcularValorMensal` (pedido do usuário: permitir informar o
 * valor mensal e deixar o motor derivar o valor do plantão, em vez do
 * caminho inverso). Mesma fórmula, direção oposta — nenhuma regra nova.
 */
export function calcularValorPlantaoDeMensal(valorMensal, quantidadePlantoes) {
  const qtd = toNum(quantidadePlantoes);
  if (!qtd) return 0;
  return toNum(valorMensal) / qtd;
}

// Fatores de conversão mensal → período/ciclo. Centralizados aqui — nunca
// espalhados. Convenção comercial padrão (mês ≈ 4 semanas / 2 quinzenas).
const FATOR_PERIODO = Object.freeze({
  [PERIODICIDADES.MENSAL]:    1,
  [PERIODICIDADES.QUINZENAL]: 0.5,
  [PERIODICIDADES.SEMANAL]:   0.25,
});

/** Valor por período de faturamento (mensal/quinzenal/semanal) a partir do valor mensal. */
export function calcularValorPorPeriodo(valorMensal, periodicidade = PERIODICIDADES.MENSAL) {
  const fator = FATOR_PERIODO[periodicidade];
  return fator === undefined ? null : toNum(valorMensal) * fator;
}

/** Valor por ciclo de cobrança — mesma tabela de fatores que período (ver nota em CICLOS). */
export function calcularValorPorCiclo(valorMensal, ciclo = CICLOS.MENSAL) {
  const fator = FATOR_PERIODO[ciclo];
  return fator === undefined ? null : toNum(valorMensal) * fator;
}

// ─── FUTURA EXPANSÃO (preparação de arquitetura, sem implementar regra) ──────
//
// Ponto de extensão único e reservado para: Desconto, Reajuste, Pacotes,
// Locação de equipamentos, Venda de insumos, Adicional noturno, Alta
// complexidade, Serviços de enfermagem, Fisioterapia, Nutrição,
// Fonoaudiologia. Por instrução explícita da EPIC-COM-002, NENHUMA dessas
// regras é implementada agora — esta função é identidade (não altera o
// valor) e existe apenas para que o pipeline de cálculo (pricingEngine/index.js)
// já tenha o ponto de encaixe certo, sem exigir mudança de assinatura quando
// as regras forem definidas.

/** Reservado — hoje não aplica nenhum ajuste (identidade). */
export function aplicarAjustesComerciais(valorBase, ajustes = {}) {
  return toNum(valorBase);
}

/** Catálogo reservado de linhas de serviço futuras — não integrado, não usado. */
export const LINHAS_SERVICO_FUTURAS = Object.freeze({
  ENFERMAGEM:     'enfermagem',
  FISIOTERAPIA:   'fisioterapia',
  NUTRICAO:       'nutricao',
  FONOAUDIOLOGIA: 'fonoaudiologia',
});

/** Catálogo reservado de tipos de ajuste futuros — não integrado, não usado. */
export const TIPOS_AJUSTE_FUTUROS = Object.freeze({
  DESCONTO:               'desconto',
  REAJUSTE:                'reajuste',
  PACOTE:                  'pacote',
  LOCACAO_EQUIPAMENTOS:    'locacao_equipamentos',
  VENDA_INSUMOS:           'venda_insumos',
  ADICIONAL_NOTURNO:       'adicional_noturno',
  ALTA_COMPLEXIDADE:       'alta_complexidade',
});
