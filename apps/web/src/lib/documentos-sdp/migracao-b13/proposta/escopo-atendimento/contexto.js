/** B13 · Fase 3 (Batch 2) — namespace `escopoAtendimento` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    escopoAtendimento: {
      pacienteNome: 'Antonio Souza Lima',
      pacienteDiagnostico: 'Sequela de AVC, hemiparesia à direita',
      responsavelNome: 'Marina Souza Lima',
      cargaHoraria: '12 horas',
      dataInicio: '2026-08-01',
      enfermeiroNome: 'Enfa. Camila Rocha',
      signatarios: [
        { nome: 'Marina Souza Lima', papel: 'Responsável pelo Paciente' },
        { nome: 'Enfa. Camila Rocha', papel: 'Responsável Técnico' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'escopoAtendimento', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'escopoAtendimento', campo: 'pacienteDiagnostico', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'escopoAtendimento', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'escopoAtendimento', campo: 'cargaHoraria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'escopoAtendimento', campo: 'dataInicio', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'escopoAtendimento', campo: 'enfermeiroNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'escopoAtendimento', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
