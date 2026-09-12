/** B13 · Fase 3 (Batch 2) — namespace `orcamentoSimplificado` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    orcamentoSimplificado: {
      pacienteNome: 'Antonio Souza Lima',
      responsavelNome: 'Marina Souza Lima',
      validade: '2026-08-15',
      cargaHoraria: '12 horas',
      plantoesMes: 30,
      valorMensal: 4800,
      valorDiario: 220,
      telefoneContato: '(16) 3600-1234',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'orcamentoSimplificado', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'orcamentoSimplificado', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'orcamentoSimplificado', campo: 'validade', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'orcamentoSimplificado', campo: 'cargaHoraria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'orcamentoSimplificado', campo: 'plantoesMes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'orcamentoSimplificado', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'orcamentoSimplificado', campo: 'valorDiario', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'orcamentoSimplificado', campo: 'telefoneContato', tipo: 'telefone', cardinalidade: 'escalar' },
]);
