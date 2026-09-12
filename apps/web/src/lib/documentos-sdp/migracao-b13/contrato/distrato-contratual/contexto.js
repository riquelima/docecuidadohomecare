/** B13 · Fase 3 (Batch 1) — namespace `distratoContratual` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    distratoContratual: {
      numero: '2026/0142',
      dataInicioContratoOriginal: '2026-08-01',
      responsavelNome: 'Marina Souza Lima',
      responsavelCpf: '123.456.789-00',
      pacienteNome: 'Antonio Souza Lima',
      dataEncerramento: '2026-07-20',
      signatarios: [
        { nome: 'Marina Souza Lima', papel: 'Contratante' },
        { papel: 'empresa' },
        { papel: 'Testemunha 1' },
        { papel: 'Testemunha 2' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'distratoContratual', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'distratoContratual', campo: 'dataInicioContratoOriginal', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'distratoContratual', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'distratoContratual', campo: 'responsavelCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'distratoContratual', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'distratoContratual', campo: 'dataEncerramento', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'distratoContratual', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
