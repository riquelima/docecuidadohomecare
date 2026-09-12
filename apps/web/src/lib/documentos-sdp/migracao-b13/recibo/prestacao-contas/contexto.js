/** B13 - Fase 3 (Batch 4) - namespace `prestacaoContas` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    prestacaoContas: {
      mesAno: 'Julho/2026',
      pacienteNome: 'Wilson Aparecido Souza',
      responsavelNome: 'Débora Souza Lima',
      contratoNumero: 'CT-2026-0033',
      historicoPagamentos: [
        { mes: 'Maio/2026', faturado: 'R$ 4.500,00', pago: 'R$ 4.500,00', dataPgto: '08/05/2026', status: 'Ok' },
        { mes: 'Junho/2026', faturado: 'R$ 4.500,00', pago: 'R$ 4.500,00', dataPgto: '09/06/2026', status: 'Ok' },
        { mes: 'Julho/2026', faturado: 'R$ 4.500,00', pago: 'R$ 0,00', dataPgto: '—', status: 'Pendente' },
      ],
      saldoEmAberto: 4500.00,
      observacoes: 'Aguardando confirmação de pagamento da competência de julho.',
      dataEmissao: '14/07/2026',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'prestacaoContas', campo: 'mesAno', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'prestacaoContas', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'prestacaoContas', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'prestacaoContas', campo: 'contratoNumero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'prestacaoContas', campo: 'historicoPagamentos', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'prestacaoContas', campo: 'saldoEmAberto', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'prestacaoContas', campo: 'observacoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'prestacaoContas', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
]);
