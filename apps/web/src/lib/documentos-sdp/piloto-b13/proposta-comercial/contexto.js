/** B13 · Piloto — namespace `propostaComercial` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    propostaComercial: {
      numero: '2026/PC-089',
      dataEmissao: '2026-07-14',
      validade: '2026-08-14',
      inicioPrevisto: '2026-08-01',
      cliente: 'Família Andrade',
      paciente: 'José Andrade',
      responsavelFinanceiroNome: 'Beatriz Andrade',
      responsavelFinanceiroTelefone: '(16) 99876-5432',
      responsavelFinanceiroEmail: 'beatriz.andrade@example.com',
      tipoAtendimento: 'Cuidador 24h',
      periodicidade: 'Diária, todos os dias',
      quantidadePlantoes: 30,
      valorMensal: 9800,
      valorTotal: 9800,
      observacoes: 'Reavaliação de escopo em 90 dias.',
      representanteEmpresa: 'Carla Mendes (Sócia-Administradora)',
      dataGeracao: '17/07/2026',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'propostaComercial', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'validade', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'inicioPrevisto', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'cliente', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'paciente', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'responsavelFinanceiroNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'responsavelFinanceiroTelefone', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'responsavelFinanceiroEmail', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'tipoAtendimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'periodicidade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'quantidadePlantoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'valorTotal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'observacoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'representanteEmpresa', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'propostaComercial', campo: 'dataGeracao', tipo: 'texto', cardinalidade: 'escalar' },
]);
