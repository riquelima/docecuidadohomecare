/**
 * pricingEngine/index.js
 * EPIC-COM-002 — Motor Oficial de Precificação Comercial.
 *
 * ÚNICA fonte de verdade para cálculo de: valor da proposta, valor mensal,
 * quantidade de plantões, memória de cálculo, valor por período, valor por
 * ciclo e observações comerciais. Nenhuma tela pode calcular esses valores
 * diretamente — toda regra tem exatamente uma implementação, aqui.
 *
 * Módulo PURO — zero IO, zero PocketBase, zero React. Recebe apenas dados
 * objetivos (tipo de atendimento, periodicidade, valor do plantão, dias de
 * atendimento, escala, quantidade de períodos, configuração comercial já
 * resolvida) e devolve o resultado estruturado. Mesmo contrato de pureza de
 * `comercialEngine`, `competenciaEngine`, `financialEngine`.
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }
 * — mesmo padrão de todo o projeto.
 *
 * Composição interna (mesma separação de responsabilidades de competenciaEngine):
 *   validator.js     → decide se a entrada é aceitável
 *   calculator.js    → regras oficiais de quantidade/valor (únicas constantes)
 *   memoryBuilder.js → memória de cálculo, desacoplada da UI
 */

import { resultadoSucesso, resultadoErro } from './errorCodes.js';
import { validarEntrada } from './validator.js';
import {
  TIPOS_ATENDIMENTO,
  PERIODICIDADES,
  CICLOS,
  PLANTOES_POR_TIPO,
  DESCRICAO_TIPO_ATENDIMENTO,
  calcularQuantidadePlantoes,
  calcularValorMensal,
  calcularValorPlantaoDeMensal,
  calcularValorPorPeriodo,
  calcularValorPorCiclo,
  aplicarAjustesComerciais,
  LINHAS_SERVICO_FUTURAS,
  TIPOS_AJUSTE_FUTUROS,
} from './calculator.js';
import { construirMemoriaCalculo } from './memoryBuilder.js';
// CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — composição
// comercial (subtotal/desconto/impostos/total) da Negociação. Módulo
// separado do ponto de extensão reservado acima (`aplicarAjustesComerciais`)
// — ver cabeçalho de comercializacao.js.
import { calcularComposicaoComercial } from './comercializacao.js';

/**
 * Monta as observações comerciais do cálculo — transparência total: nunca
 * esconde o motivo de uma quantidade "zero" ou de uma regra aplicada (mesmo
 * princípio de `competenciaResolver`/`competenciaConferencia`: "nunca
 * esconder motivo").
 */
function gerarObservacoes({ tipoAtendimento, quantidadePlantoes, dataInicio, dataFim }) {
  const observacoes = [];
  const descricao = DESCRICAO_TIPO_ATENDIMENTO[tipoAtendimento];
  if (descricao) observacoes.push(descricao);

  if (
    (tipoAtendimento === TIPOS_ATENDIMENTO.FINAIS_DE_SEMANA ||
      tipoAtendimento === TIPOS_ATENDIMENTO.DIAS_PERSONALIZADOS) &&
    quantidadePlantoes === 0
  ) {
    observacoes.push(
      `Nenhum dia correspondente encontrado no período informado (${dataInicio} a ${dataFim}) — quantidade de plantões resultou em zero.`
    );
  }

  return observacoes;
}

/**
 * Calcula a precificação comercial completa a partir de dados objetivos.
 * Único ponto de cálculo oficial — qualquer módulo (Propostas, Contratos,
 * Simulações, Dashboard Comercial, CRM, APIs futuras) deve chamar esta
 * função (ou `pricingService.calcularPrecificacaoProposta`, que apenas a
 * repassa) em vez de reimplementar qualquer regra.
 *
 * @param {{
 *   tipoAtendimento: string,        // TIPOS_ATENDIMENTO.*
 *   valorPlantao: number,
 *   periodicidade?: string,         // PERIODICIDADES.* — default MENSAL
 *   ciclo?: string,                 // CICLOS.* — default = periodicidade
 *   dataInicio?: string,            // 'YYYY-MM-DD' — obrigatório p/ FINAIS_DE_SEMANA e DIAS_PERSONALIZADOS
 *   dataFim?: string,               // 'YYYY-MM-DD'
 *   diasSelecionados?: number[],    // 0-6 — obrigatório p/ DIAS_PERSONALIZADOS
 *   quantidadePersonalizada?: number, // obrigatório p/ QUANTIDADE_PERSONALIZADA
 *   configuracaoComercial?: object, // repassado tal qual em `detalhamento` — nunca lido pelo motor
 *   mostrarMemoriaCalculo?: boolean, // default true — ver memoryBuilder.js
 *   ajustes?: object,               // reservado (futuro) — repassado a aplicarAjustesComerciais (hoje identidade)
 * }} entrada
 * @returns {{ok:true, dados:{
 *   valorPlantao:number, quantidadePlantoes:number, valorMensal:number,
 *   tipoEscala:string, periodicidade:string,
 *   memoriaCalculo:object, observacoes:string[], detalhamento:object,
 * }} | {ok:false, erro:{codigo:string, mensagem:string}}}
 */
export function calcularPrecificacao(entrada = {}) {
  const validacao = validarEntrada(entrada);
  if (!validacao.valido) {
    const primeiro = validacao.problemas[0];
    return resultadoErro(
      primeiro.codigo,
      validacao.problemas.map(p => p.mensagem).join(' ')
    );
  }

  const {
    tipoAtendimento,
    valorPlantao,
    periodicidade = PERIODICIDADES.MENSAL,
    ciclo = periodicidade,
    dataInicio = null,
    dataFim = null,
    diasSelecionados = null,
    quantidadePersonalizada = null,
    configuracaoComercial = null,
    mostrarMemoriaCalculo = true,
    ajustes = null,
  } = entrada;

  const qtdResultado = calcularQuantidadePlantoes(entrada);
  if (!qtdResultado.ok) {
    return resultadoErro(qtdResultado.codigo, 'Falha ao calcular quantidade de plantões.');
  }
  const quantidadePlantoes = qtdResultado.valor;

  const valorMensalBruto = calcularValorMensal(valorPlantao, quantidadePlantoes);
  // Ponto de extensão reservado (desconto/reajuste/pacotes/etc.) — hoje
  // identidade, por instrução explícita da epic (não implementar agora).
  const valorMensal = aplicarAjustesComerciais(valorMensalBruto, ajustes || {});

  const valorPorPeriodo = calcularValorPorPeriodo(valorMensal, periodicidade);
  const valorPorCiclo   = calcularValorPorCiclo(valorMensal, ciclo);

  const memoriaCalculo = construirMemoriaCalculo({
    valorPlantao,
    quantidadePlantoes,
    valorMensal,
    tipoAtendimento,
    descricaoRegra: DESCRICAO_TIPO_ATENDIMENTO[tipoAtendimento],
    mostrarMemoriaCalculo,
  });

  const observacoes = gerarObservacoes({ tipoAtendimento, quantidadePlantoes, dataInicio, dataFim });

  return resultadoSucesso({
    valorPlantao: Number(valorPlantao),
    quantidadePlantoes,
    valorMensal,
    tipoEscala: tipoAtendimento,
    periodicidade,
    memoriaCalculo,
    observacoes,
    detalhamento: {
      // "Valor da proposta" (OBJETIVO) — valor no período de faturamento
      // efetivamente proposto, derivado do valor mensal.
      valorProposta: valorPorPeriodo,
      valorPorPeriodo,
      valorPorCiclo,
      ciclo,
      dataInicio,
      dataFim,
      diasSelecionados,
      quantidadePersonalizada,
      configuracaoComercial, // repassado tal qual — o motor nunca interpreta este objeto
      mostrarMemoriaCalculo,
    },
  });
}

export {
  TIPOS_ATENDIMENTO,
  PERIODICIDADES,
  CICLOS,
  PLANTOES_POR_TIPO,
  DESCRICAO_TIPO_ATENDIMENTO,
  // Pedido do usuário — "valor mensal fechado": telas podem calcular a
  // quantidade de plantões isoladamente (sem valor do plantão) e derivar o
  // valor do plantão a partir de um valor mensal já negociado.
  calcularQuantidadePlantoes,
  calcularValorPlantaoDeMensal,
  // Reservado — futura expansão (não implementado, ver calculator.js)
  LINHAS_SERVICO_FUTURAS,
  TIPOS_AJUSTE_FUTUROS,
  // Composição comercial da Negociação (desconto/impostos) — 2026-08-17
  calcularComposicaoComercial,
};
