/** B13 · Fase 3 (Batch 1) — namespace `reajusteContratual` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    reajusteContratual: {
      responsavelNome: 'Marina Souza Lima',
      pacienteNome: 'Antonio Souza Lima',
      numero: '2026/0142',
      valorMensalNovo: 5040,
      diaVencimento: '5',
      signatarios: [{ papel: 'empresa' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'reajusteContratual', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reajusteContratual', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reajusteContratual', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reajusteContratual', campo: 'valorMensalNovo', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'reajusteContratual', campo: 'diaVencimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reajusteContratual', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
