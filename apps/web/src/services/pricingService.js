/**
 * pricingService.js
 * EPIC-COM-002 — ponto único de entrada PÚBLICO do Motor de Precificação
 * Comercial (`@/lib/pricingEngine`).
 *
 * Hoje é um repasse direto (zero IO) — o motor recebe apenas dados
 * objetivos e não consulta PocketBase. Este arquivo é, ainda assim, o local
 * recomendado para qualquer módulo (Propostas, Contratos, Simulações,
 * Dashboard Comercial, CRM, APIs futuras) importar, em vez de importar
 * `@/lib/pricingEngine` diretamente — mesma convenção de serviço fino usado
 * por `competenciaConferenciaService` sobre `competenciaConferencia`.
 *
 * Reservado como ponto de extensão futuro para IO (ex.: buscar configuração
 * comercial via `comercialEngine`/`financeiroAdapter` antes de calcular) —
 * sem alterar a assinatura pública quando isso for implementado.
 *
 * Nenhuma regra de negócio vive aqui — toda regra está em
 * `@/lib/pricingEngine` (calculator.js/validator.js/memoryBuilder.js).
 */

import {
  calcularPrecificacao, TIPOS_ATENDIMENTO, PERIODICIDADES, CICLOS,
  calcularQuantidadePlantoes, calcularValorPlantaoDeMensal,
  calcularComposicaoComercial,
} from '@/lib/pricingEngine';

/**
 * Calcula a precificação de uma proposta comercial. Repasse direto a
 * `pricingEngine.calcularPrecificacao` — nenhum cálculo ocorre aqui.
 *
 * @param {object} entrada — ver JSDoc de `pricingEngine/index.js`
 * @returns {{ok:true, dados:object} | {ok:false, erro:{codigo,mensagem}}}
 */
export function calcularPrecificacaoProposta(entrada) {
  return calcularPrecificacao(entrada);
}

/**
 * Calcula somente a quantidade de plantões (sem exigir valor do plantão) —
 * usado pela tela de Proposta para derivar o valor do plantão a partir de um
 * "valor mensal fechado" informado pelo usuário.
 * @returns {{ ok:true, valor:number } | { ok:false, codigo:string }}
 */
export function calcularQuantidadePlantoesProposta(entrada) {
  return calcularQuantidadePlantoes(entrada);
}

/** Deriva o valor do plantão a partir do valor mensal fechado. Repasse direto. */
export function calcularValorPlantaoAPartirDoMensal(valorMensal, quantidadePlantoes) {
  return calcularValorPlantaoDeMensal(valorMensal, quantidadePlantoes);
}

/**
 * CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — composição
 * comercial da Negociação (subtotal → desconto → subtotal líquido →
 * impostos → total). Repasse direto a `pricingEngine.calcularComposicaoComercial`
 * — nenhum cálculo ocorre aqui. Único ponto que Modal de Negociação e
 * Proposta (documento) devem chamar; nenhuma tela recalcula esta fórmula.
 * @param {{ subtotal?: number, descontoPercentual?: number, impostoPercentual?: number }} entrada
 */
export function calcularComposicaoComercialProposta(entrada) {
  return calcularComposicaoComercial(entrada);
}

export { TIPOS_ATENDIMENTO, PERIODICIDADES, CICLOS };
