/** B13 · Fase 3 (Batch 1) — namespace `suspensaoAtendimento` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    suspensaoAtendimento: {
      numero: '2026/0142',
      responsavelNome: 'Marina Souza Lima',
      responsavelCpf: '123.456.789-00',
      pacienteNome: 'Antonio Souza Lima',
      dataSuspensao: '2026-07-20',
      motivo: 'Internação hospitalar temporária do paciente.',
      duracaoPrevista: '15 dias',
      dataRetornoEstimada: '2026-08-04',
      signatarios: [
        { nome: 'Marina Souza Lima', papel: 'Contratante' },
        { papel: 'empresa' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'suspensaoAtendimento', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'suspensaoAtendimento', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'suspensaoAtendimento', campo: 'responsavelCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'suspensaoAtendimento', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'suspensaoAtendimento', campo: 'dataSuspensao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'suspensaoAtendimento', campo: 'motivo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'suspensaoAtendimento', campo: 'duracaoPrevista', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'suspensaoAtendimento', campo: 'dataRetornoEstimada', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'suspensaoAtendimento', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
