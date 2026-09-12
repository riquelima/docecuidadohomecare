/** B13 · Fase 3 (Batch 2) — namespace `simulacaoFinanceira` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    simulacaoFinanceira: {
      pacienteNome: 'Antonio Souza Lima',
      responsavelNome: 'Marina Souza Lima',
      cargaHoraria: '12 horas',
      plantoesMes: 30,
      valorMensal: 4800,
      valorDiario: 220,
      diaVencimento: '5',
      signatarios: [
        { nome: 'Marina Souza Lima', papel: 'Responsável pelo Paciente' },
        { papel: 'empresa' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'simulacaoFinanceira', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'simulacaoFinanceira', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'simulacaoFinanceira', campo: 'cargaHoraria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'simulacaoFinanceira', campo: 'plantoesMes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'simulacaoFinanceira', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'simulacaoFinanceira', campo: 'valorDiario', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'simulacaoFinanceira', campo: 'diaVencimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'simulacaoFinanceira', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
