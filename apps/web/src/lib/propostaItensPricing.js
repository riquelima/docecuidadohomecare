/**
 * propostaItensPricing.js — Bug de Homologação: Edição de Proposta
 * (Pricing Engine x Itens da Proposta divergentes / descrição não-comercial).
 *
 * Fonte ÚNICA da regra "como o resultado do Pricing Engine vira item(ns) de
 * proposta". Usada tanto no backend (`workflowEngine/workflowExecutor.js`,
 * criação da Proposta Rascunho a partir do Lead) quanto no frontend
 * (`PropostaFormModal.jsx`, edição) — para que nunca exista uma segunda
 * lógica que possa divergir da primeira (a mesma classe de bug do BUG-014).
 *
 * Regra de negócio: enquanto a Precificação (Pricing Engine) estiver ativa
 * numa proposta, os itens do tipo "cuidador" são SEMPRE derivados do
 * resultado do Pricing — nunca editados manualmente. Para "24 horas"
 * (vinte_quatro_horas), o Pricing representa 2 turnos de 12h (Diurno +
 * Noturno) — o item precisa refletir 2 posições reais, nunca 1 posição
 * "cobrindo" 24h sozinha.
 *
 * IMPORTANTE (Bug de Homologação #3): a descrição do item é a que aparece
 * na Proposta impressa/enviada ao CLIENTE — nunca deve usar o vocabulário
 * interno do Pricing Engine (`DESCRICAO_TIPO_ATENDIMENTO`, que existe só
 * para memória de cálculo/observações internas e inclui contagem de
 * plantões, ex.: "24 horas (62 plantões/mês)"). Este arquivo mantém seu
 * PRÓPRIO vocabulário comercial (`DESCRICAO_COMERCIAL_ITEM`), deliberadamente
 * desacoplado do vocabulário interno do Pricing — a lógica de precificação
 * nunca deve vazar para o texto que o cliente lê.
 *
 * Puro — zero IO, zero PocketBase, zero React. Qualquer chamador (workflow
 * handler ou componente React) decide o que fazer com o array retornado.
 */

export const OBSERVACAO_ITEM_AUTOMATICO = 'Gerado automaticamente pelo Pricing Engine — não editável manualmente enquanto a precificação estiver ativa.';

// Vocabulário COMERCIAL (o que o cliente lê na Proposta) — nunca o
// vocabulário interno do Pricing Engine. "vinte_quatro_horas" é tratado à
// parte (2 itens: Cuidador Diurno + Cuidador Noturno), não tem entrada aqui.
const DESCRICAO_COMERCIAL_ITEM = Object.freeze({
  doze_horas_diario: 'Cuidador — 12 Horas Diário',
  segunda_a_sexta: 'Cuidador — Segunda a Sexta',
  segunda_a_sabado: 'Cuidador — Segunda a Sábado',
  finais_de_semana: 'Cuidador — Finais de Semana',
  dias_personalizados: 'Cuidador — Dias Personalizados',
  quantidade_personalizada: 'Cuidador — Cobertura Personalizada',
});

/**
 * @param {{ tipoPrecificacao: string, quantidadePlantoes: number, valorPlantao: number, tituloFallback?: string }} args
 * @returns {Array<{ tipo_item: 'cuidador', descricao: string, quantidade: number, valor_unitario: number, observacoes: string }>}
 */
export function gerarItensPricing({ tipoPrecificacao, quantidadePlantoes, valorPlantao, tituloFallback }) {
  const totalPlantoes = Number(quantidadePlantoes) || 0;
  const valorUnitario = Number(valorPlantao) || 0;

  if (tipoPrecificacao === 'vinte_quatro_horas') {
    // 24h = Cobertura 24 Horas, prestada por 2 turnos de 12h (Diurno +
    // Noturno) — nunca 1 item só "cobrindo" 24h sozinho.
    // Correção (2026-07-07): usar `|| 31` no cálculo do noturno quebrava para
    // totalPlantoes=0 (entrada inválida), pois `(0 - 31) = -31` é truthy em
    // JS e nunca caía no fallback — produzia quantidade negativa. Agora o
    // fallback é explícito por condição, não por truthiness.
    const qtdDiurno = totalPlantoes > 0 ? Math.floor(totalPlantoes / 2) : 31;
    const qtdNoturno = totalPlantoes > 0 ? (totalPlantoes - qtdDiurno) : 31;
    return [
      { tipo_item: 'cuidador', descricao: 'Cuidador Diurno — Cobertura 24 Horas (turno 12h)', quantidade: qtdDiurno, valor_unitario: valorUnitario, observacoes: OBSERVACAO_ITEM_AUTOMATICO },
      { tipo_item: 'cuidador', descricao: 'Cuidador Noturno — Cobertura 24 Horas (turno 12h)', quantidade: qtdNoturno, valor_unitario: valorUnitario, observacoes: OBSERVACAO_ITEM_AUTOMATICO },
    ];
  }

  const descricaoTipo = DESCRICAO_COMERCIAL_ITEM[tipoPrecificacao] || tituloFallback || 'Cuidador — Atendimento Home Care';
  return [
    { tipo_item: 'cuidador', descricao: descricaoTipo, quantidade: totalPlantoes || 1, valor_unitario: valorUnitario, observacoes: OBSERVACAO_ITEM_AUTOMATICO },
  ];
}
