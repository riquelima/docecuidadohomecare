/** B13 - Fase 3 (Batch 4) - namespace `cobranca` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    cobranca: {
      responsavelNome: 'Marcos Vinícius Andrade',
      pacienteNome: 'Helena Andrade',
      contratoNumero: 'CT-2026-0142',
      dataEmissao: '14/07/2026',
      valoresEmAberto: [
        { referencia: 'Mensalidade 06/2026', vencimento: '10/06/2026', valorOriginal: 'R$ 4.200,00', correcaoJuros: 'R$ 84,00', totalAtualizado: 'R$ 4.284,00' },
        { referencia: 'Mensalidade 07/2026', vencimento: '10/07/2026', valorOriginal: 'R$ 4.200,00', correcaoJuros: 'R$ 0,00', totalAtualizado: 'R$ 4.200,00' },
      ],
      totalAPagar: 8484.00,
      telefoneContato: '(16) 3333-4455',
      representanteEmpresa: 'Financeiro Doce Cuidado',
      signatarios: [{ nome: 'Financeiro Doce Cuidado', papel: 'Financeiro' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'cobranca', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'cobranca', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'cobranca', campo: 'contratoNumero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'cobranca', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'cobranca', campo: 'valoresEmAberto', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'cobranca', campo: 'totalAPagar', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'cobranca', campo: 'telefoneContato', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'cobranca', campo: 'representanteEmpresa', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'cobranca', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
