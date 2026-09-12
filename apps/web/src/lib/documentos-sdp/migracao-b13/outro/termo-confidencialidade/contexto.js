/** B13 - Fase 3 (Batch 4) - namespace `termoConfidencialidade` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    termoConfidencialidade: {
      dataEmissao: '15/07/2026',
      profissionalNome: 'Rodrigo Nunes Cardoso',
      profissionalCpf: '789.123.456-00',
      empresaRazaoSocial: 'Doce Cuidado Home Care Assistência Domiciliar Ltda',
      signatarios: [
        { nome: 'Rodrigo Nunes Cardoso', papel: 'CPF: 789.123.456-00' },
        { nome: 'Doce Cuidado Home Care', papel: 'Testemunha Institucional' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'termoConfidencialidade', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'termoConfidencialidade', campo: 'profissionalNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'termoConfidencialidade', campo: 'profissionalCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'termoConfidencialidade', campo: 'empresaRazaoSocial', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'termoConfidencialidade', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
