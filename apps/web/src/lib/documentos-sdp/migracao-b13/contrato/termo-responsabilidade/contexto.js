/** B13 · Fase 3 (Batch 1) — namespace `termoResponsabilidade` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    termoResponsabilidade: {
      responsavelNome: 'Marina Souza Lima',
      responsavelCpf: '123.456.789-00',
      responsavelRg: '34.567.890-1',
      responsavelParentesco: 'Filha',
      pacienteNome: 'Antonio Souza Lima',
      signatarios: [
        { nome: 'Marina Souza Lima', papel: 'Declarante / Responsável' },
        { papel: 'empresa' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'termoResponsabilidade', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'termoResponsabilidade', campo: 'responsavelCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'termoResponsabilidade', campo: 'responsavelRg', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'termoResponsabilidade', campo: 'responsavelParentesco', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'termoResponsabilidade', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'termoResponsabilidade', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
