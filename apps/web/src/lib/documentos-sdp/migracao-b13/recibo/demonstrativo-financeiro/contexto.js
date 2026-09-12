/** B13 - Fase 3 (Batch 4) - namespace `demonstrativoFinanceiro` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    demonstrativoFinanceiro: {
      pacienteNome: 'Osvaldo Ribeiro Neto',
      responsavelNome: 'Cláudia Ribeiro',
      contratoNumero: 'CT-2026-0087',
      mesAno: 'Julho/2026',
      servicos: [
        { servico: 'Plantões regulares (12h)', qtd: '26', valorUnit: 'R$ 180,00', total: 'R$ 4.680,00' },
        { servico: 'Plantões em feriados', qtd: '2', valorUnit: 'R$ 220,00', total: 'R$ 440,00' },
        { servico: 'Plantões extras', qtd: '1', valorUnit: 'R$ 200,00', total: 'R$ 200,00' },
      ],
      totalDoMes: 5320.00,
      valorFaturado: 5320.00,
      valorPago: 5320.00,
      saldo: 0,
      situacao: '( ) Pago (X) Parcial ( ) Em aberto ( ) Vencido',
      dataPagamento: '05/07/2026',
      observacoes: 'Sem pendências registradas nesta competência.',
      signatarios: [
        { nome: 'Cláudia Ribeiro', papel: 'Responsável Financeiro — Ciente do Demonstrativo' },
        { nome: 'Financeiro Doce Cuidado', papel: 'Financeiro' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'demonstrativoFinanceiro', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'demonstrativoFinanceiro', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'demonstrativoFinanceiro', campo: 'contratoNumero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'demonstrativoFinanceiro', campo: 'mesAno', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'demonstrativoFinanceiro', campo: 'servicos', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'demonstrativoFinanceiro', campo: 'totalDoMes', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'demonstrativoFinanceiro', campo: 'valorFaturado', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'demonstrativoFinanceiro', campo: 'valorPago', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'demonstrativoFinanceiro', campo: 'saldo', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'demonstrativoFinanceiro', campo: 'situacao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'demonstrativoFinanceiro', campo: 'dataPagamento', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'demonstrativoFinanceiro', campo: 'observacoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'demonstrativoFinanceiro', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
