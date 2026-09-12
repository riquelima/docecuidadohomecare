/** B13 · Piloto — namespace `reciboPagamento` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    reciboPagamento: {
      numero: '2026/REC-0231',
      dataEmissao: '2026-07-14',
      respFinanceiroNome: 'Marina Souza Lima',
      respFinanceiroCpf: '123.456.789-00',
      valorMensal: 4800,
      pacienteNome: 'Antonio Souza Lima',
      contratoNumero: '2026/0142',
      mesAno: 'Julho/2026',
      formaCobranca: 'Mensal fixa',
      pacienteCidade: 'Ribeirão Preto/SP',
      representanteEmpresa: 'Carla Mendes (Sócia-Administradora)',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'reciboPagamento', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamento', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamento', campo: 'respFinanceiroNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamento', campo: 'respFinanceiroCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamento', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamento', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamento', campo: 'contratoNumero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamento', campo: 'mesAno', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamento', campo: 'formaCobranca', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamento', campo: 'pacienteCidade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reciboPagamento', campo: 'representanteEmpresa', tipo: 'texto', cardinalidade: 'escalar' },
]);
