/** B13 - Fase 3 (Batch 4) - namespace `suspensaoPrestador` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    suspensaoPrestador: {
      dataEmissao: '15/07/2026',
      profissionalNome: 'Marcio Alves Teixeira',
      profissionalFuncao: 'Cuidador de Idosos',
      empresaNomeFantasia: 'Doce Cuidado Home Care',
      periodoDias: '10',
      motivo: 'Descumprimento reiterado do horário de plantão sem justificativa, mesmo após advertência formal anterior.',
      condicaoRetorno: 'Reunião de alinhamento com a coordenação e assinatura de termo de compromisso',
      signatarios: [
        { nome: 'Marcio Alves Teixeira', papel: 'Ciente — ou em desacordo (registrar motivo)' },
        { nome: 'Doce Cuidado Home Care', papel: 'Coordenação / RH' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'suspensaoPrestador', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'suspensaoPrestador', campo: 'profissionalNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'suspensaoPrestador', campo: 'profissionalFuncao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'suspensaoPrestador', campo: 'empresaNomeFantasia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'suspensaoPrestador', campo: 'periodoDias', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'suspensaoPrestador', campo: 'motivo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'suspensaoPrestador', campo: 'condicaoRetorno', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'suspensaoPrestador', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
