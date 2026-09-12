/** B13 · Fase 3 (Batch 2) — namespace `cartaNegociacao` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    cartaNegociacao: {
      responsavelNome: 'Marina Souza Lima',
      pacienteNome: 'Antonio Souza Lima',
      valorMensal: 7200,
      dataInicio: '2026-08-01',
      formaCobranca: 'Boleto bancário, mensal',
      diaVencimento: 10,
      signatarios: [{ papel: 'empresa' }, { papel: 'responsavel' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'cartaNegociacao', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'cartaNegociacao', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'cartaNegociacao', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'cartaNegociacao', campo: 'dataInicio', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'cartaNegociacao', campo: 'formaCobranca', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'cartaNegociacao', campo: 'diaVencimento', tipo: 'numero', cardinalidade: 'escalar' },
  { namespace: 'cartaNegociacao', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
