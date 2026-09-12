/** B13 · Fase 3 (Batch 1) — namespace `renovacaoContratual` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    renovacaoContratual: {
      numero: '2026/0142',
      dataInicioOriginal: '2025-08-01',
      dataFimOriginal: '2026-07-31',
      responsavelNome: 'Marina Souza Lima',
      responsavelCpf: '123.456.789-00',
      pacienteNome: 'Antonio Souza Lima',
      valorMensal: 5040,
      diaVencimento: '5',
      formaCobranca: 'Mensal fixa',
      signatarios: [
        { nome: 'Marina Souza Lima', papel: 'Contratante' },
        { papel: 'empresa' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'renovacaoContratual', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'renovacaoContratual', campo: 'dataInicioOriginal', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'renovacaoContratual', campo: 'dataFimOriginal', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'renovacaoContratual', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'renovacaoContratual', campo: 'responsavelCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'renovacaoContratual', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'renovacaoContratual', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'renovacaoContratual', campo: 'diaVencimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'renovacaoContratual', campo: 'formaCobranca', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'renovacaoContratual', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
