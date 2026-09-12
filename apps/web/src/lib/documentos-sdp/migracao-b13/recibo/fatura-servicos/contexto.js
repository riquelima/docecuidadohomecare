/** B13 - Fase 3 (Batch 4) - namespace `faturaServicos` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    faturaServicos: {
      numero: 'FAT-2026-0713',
      mesAno: 'Julho/2026',
      destinatarioNome: 'Beatriz Lemos Farias',
      pacienteNome: 'Aurora Farias',
      contratoNumero: 'CT-2026-0055',
      dataEmissao: '14/07/2026',
      diaVencimento: '10',
      cargaHoraria: '12h',
      plantoesMes: '26',
      valorMensal: 5040.00,
      chavePix: '(16) 3222-1188',
      banco: 'Banco Itaú',
      agenciaConta: 'Ag. 1234 · CC 56789-0',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'faturaServicos', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'mesAno', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'destinatarioNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'contratoNumero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'diaVencimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'cargaHoraria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'plantoesMes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'chavePix', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'banco', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'faturaServicos', campo: 'agenciaConta', tipo: 'texto', cardinalidade: 'escalar' },
]);
