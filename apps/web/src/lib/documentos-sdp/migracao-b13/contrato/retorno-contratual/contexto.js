/** B13 · Fase 3 (Batch 1) — namespace `retornoContratual` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    retornoContratual: {
      responsavelNome: 'Marina Souza Lima',
      pacienteNome: 'Antonio Souza Lima',
      numero: '2026/0142',
      dataRetorno: '2026-08-01',
      valorMensal: 4800,
      diaVencimento: '5',
      signatarios: [
        { papel: 'empresa' },
        { nome: 'Marina Souza Lima', papel: 'Responsável — Ciente do Retorno' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'retornoContratual', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'retornoContratual', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'retornoContratual', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'retornoContratual', campo: 'dataRetorno', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'retornoContratual', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'retornoContratual', campo: 'diaVencimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'retornoContratual', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
