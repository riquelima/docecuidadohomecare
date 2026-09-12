/** B13 · Fase 3 (Batch 2) — namespace `comparativoPlanos` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    comparativoPlanos: {
      pacienteNome: 'Antonio Souza Lima',
      responsavelNome: 'Marina Souza Lima',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'comparativoPlanos', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comparativoPlanos', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
]);
