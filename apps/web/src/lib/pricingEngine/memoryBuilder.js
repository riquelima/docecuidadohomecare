/**
 * pricingEngine/memoryBuilder.js
 * Memória de Cálculo do Motor de Precificação Comercial (EPIC-COM-002).
 *
 * Módulo PURO — totalmente desacoplado da UI (zero React, zero DOM). Gera uma
 * estrutura de dados pronta para exibição (`linhas`) e um texto já formatado
 * (`texto`), mas quem decide RENDERIZAR ou não é sempre a tela — este módulo
 * sempre constrói a memória, independentemente do valor de
 * `mostrarMemoriaCalculo` (ver FLAG na especificação da epic).
 *
 * Formatação de moeda: local e independente (mesmo padrão já usado em
 * `financialEngine/explainer.js`, que também formata "R$ ..." sem depender de
 * `@/lib/formatters` — mantém o motor livre de qualquer import de camada de UI).
 */

import { toNum } from './errorCodes.js';

/** Formata número como moeda BR — "R$ 15.500,00". Função local, sem dependências externas. */
export function formatarMoeda(valor) {
  const num = toNum(valor);
  const negativo = num < 0;
  const fixo = Math.abs(num).toFixed(2);
  const [inteiro, decimal] = fixo.split('.');
  const comSeparador = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${negativo ? '-' : ''}R$ ${comSeparador},${decimal}`;
}

/**
 * Constrói a memória de cálculo completa.
 *
 * @param {{
 *   valorPlantao:number, quantidadePlantoes:number, valorMensal:number,
 *   tipoAtendimento:string, descricaoRegra?:string,
 *   mostrarMemoriaCalculo?:boolean,
 * }} dados
 * @returns {{
 *   linhas: {label:string, valor:string}[],
 *   texto: string,
 *   visivel: boolean,
 * }}
 */
export function construirMemoriaCalculo(dados = {}) {
  const {
    valorPlantao, quantidadePlantoes, valorMensal,
    descricaoRegra, mostrarMemoriaCalculo = true,
  } = dados;

  const linhas = [
    { label: 'Valor do plantão',          valor: formatarMoeda(valorPlantao) },
    { label: 'Quantidade de plantões',    valor: String(toNum(quantidadePlantoes)) },
    { label: 'Cálculo',                   valor: `${toNum(quantidadePlantoes)} × ${formatarMoeda(valorPlantao)}` },
    { label: 'Total',                     valor: formatarMoeda(valorMensal) },
  ];

  if (descricaoRegra) {
    linhas.unshift({ label: 'Regra aplicada', valor: descricaoRegra });
  }

  // Texto pronto para exibição (ex.: em PDF de proposta ou tooltip) — mesmo
  // conteúdo de `linhas`, apenas serializado.
  const texto = linhas.map(l => `${l.label}:\n${l.valor}`).join('\n\n');

  return {
    linhas,
    texto,
    // O motor SEMPRE gera a memória (por instrução explícita da epic) — este
    // campo só comunica de volta a preferência de exibição recebida, nunca
    // condiciona a geração em si. A decisão de exibir ou não é da tela.
    visivel: mostrarMemoriaCalculo !== false,
  };
}
