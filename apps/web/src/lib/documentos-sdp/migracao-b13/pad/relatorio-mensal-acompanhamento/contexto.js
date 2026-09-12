/** B13 - Fase 3 (Batch 3) - namespace `relatorioMensal` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    relatorioMensal: {
      pacienteNome: 'Antonio Souza Lima',
      periodo: 'Junho/2026',
      modalidadeAtendimento: 'Cuidador 12h diurno',
      responsavelNome: 'Marina Souza Lima',
      enfermeiroNome: 'Camila Rocha',
      enfermeiroCoren: 'COREN-SP 123456',
      cuidadorNome: 'Juliana Prado',
      evolucaoClinica: 'Paciente manteve-se clinicamente estável ao longo do mês, com boa adesão ao plano de cuidados e leve melhora da força muscular no membro superior direito em comparação ao mês anterior.',
      intercorrencias: 'Não foram registradas intercorrências no período.',
      sinaisVitaisMedias: [
        { parametro: 'Pressão Arterial', media: '124/80 mmHg', minimo: '110/70 mmHg', maximo: '138/88 mmHg', observacoes: 'Dentro da meta' },
        { parametro: 'Frequência Cardíaca', media: '76 bpm', minimo: '68 bpm', maximo: '88 bpm', observacoes: '' },
        { parametro: 'Temperatura', media: '36,4 °C', minimo: '36,0 °C', maximo: '36,9 °C', observacoes: '' },
        { parametro: 'Saturação O₂', media: '97%', minimo: '95%', maximo: '99%', observacoes: 'Ar ambiente' },
      ],
      aderenciaPlano: [
        { item: 'Higiene e conforto', aderencia: 'Total', observacao: '' },
        { item: 'Alimentação', aderencia: 'Total', observacao: '' },
        { item: 'Medicação', aderencia: 'Total', observacao: '' },
        { item: 'Exercícios/mobilidade', aderencia: 'Parcial', observacao: 'Paciente recusou 2 sessões por cansaço' },
      ],
      avaliacaoEnfermagem: 'Cuidado prestado com qualidade e regularidade. Recomenda-se manter o plano assistencial vigente, com reforço nos exercícios de mobilidade.',
      recomendacoes: 'Reforçar estímulo à deambulação assistida e manter acompanhamento nutricional mensal.',
      signatarios: [
        { nome: 'Camila Rocha', papel: 'Coordenação de Enfermagem', documento: 'COREN-SP 123456' },
        { nome: 'Marina Souza Lima', papel: 'Responsável pelo Paciente' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'relatorioMensal', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'relatorioMensal', campo: 'periodo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioMensal', campo: 'modalidadeAtendimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioMensal', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioMensal', campo: 'enfermeiroNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioMensal', campo: 'enfermeiroCoren', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioMensal', campo: 'cuidadorNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioMensal', campo: 'evolucaoClinica', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioMensal', campo: 'intercorrencias', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioMensal', campo: 'sinaisVitaisMedias', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'relatorioMensal', campo: 'aderenciaPlano', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'relatorioMensal', campo: 'avaliacaoEnfermagem', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioMensal', campo: 'recomendacoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioMensal', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
