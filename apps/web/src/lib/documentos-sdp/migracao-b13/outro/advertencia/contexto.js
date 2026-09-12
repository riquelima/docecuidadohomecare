/** B13 - Fase 3 (Batch 4) - namespace `advertencia` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    advertencia: {
      dataEmissao: '15/07/2026',
      profissionalNome: 'Edson Farias Batista',
      profissionalFuncao: 'Cuidador de Idosos',
      empresaNomeFantasia: 'Doce Cuidado Home Care',
      motivo: 'Atraso reiterado no horário de início do plantão sem comunicação prévia à coordenação, em 3 ocasiões no mês de junho de 2026.',
      datasOcorrencia: '05/06/2026 · 12/06/2026 · 19/06/2026',
      baseLegal: '(X) Cláusulas do Contrato de Prestação de Serviços ( ) Termo de Confidencialidade assinado ( ) Código de Conduta Profissional (X) Orientações da coordenação ( ) Outras',
      signatarios: [
        { nome: 'Edson Farias Batista', papel: 'Ciente e de acordo — ou em desacordo (registrar)' },
        { nome: 'Doce Cuidado Home Care', papel: 'Coordenação / RH' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'advertencia', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'advertencia', campo: 'profissionalNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'advertencia', campo: 'profissionalFuncao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'advertencia', campo: 'empresaNomeFantasia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'advertencia', campo: 'motivo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'advertencia', campo: 'datasOcorrencia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'advertencia', campo: 'baseLegal', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'advertencia', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
