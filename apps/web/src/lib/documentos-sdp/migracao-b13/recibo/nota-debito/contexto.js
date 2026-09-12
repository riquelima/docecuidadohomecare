/** B13 - Fase 3 (Batch 4) - namespace `notaDebito` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    notaDebito: {
      numero: 'ND-2026-0311',
      dataEmissao: '14/07/2026',
      responsavelNome: 'Ivo Castilho Prado',
      pacienteNome: 'Neusa Castilho',
      contratoNumero: 'CT-2026-0099',
      mesAno: 'Julho/2026',
      itens: [
        { descricao: 'Plantão em feriado — 09/07/2026', qtd: '1', valorUnit: 'R$ 220,00', total: 'R$ 220,00' },
        { descricao: 'Plantão extra — 12/07/2026', qtd: '1', valorUnit: 'R$ 200,00', total: 'R$ 200,00' },
      ],
      totalDebito: 420.00,
      vencimentoTexto: 'Este débito será incluído na próxima fatura com vencimento em 10/08/2026.',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'notaDebito', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'notaDebito', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'notaDebito', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'notaDebito', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'notaDebito', campo: 'contratoNumero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'notaDebito', campo: 'mesAno', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'notaDebito', campo: 'itens', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'notaDebito', campo: 'totalDebito', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'notaDebito', campo: 'vencimentoTexto', tipo: 'texto', cardinalidade: 'escalar' },
]);
