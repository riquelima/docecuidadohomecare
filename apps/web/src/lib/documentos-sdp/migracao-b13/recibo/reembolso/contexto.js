/** B13 - Fase 3 (Batch 4) - namespace `reembolso` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    reembolso: {
      dataEmissao: '14/07/2026',
      solicitanteNome: 'Patrícia Nogueira Melo',
      pacienteNome: 'Elza Nogueira',
      tipo: '(X) Reembolso ao cliente ( ) Reembolso ao profissional',
      despesas: [
        { data: '02/07/2026', descricao: 'Fralda geriátrica (compra emergencial)', notaRecibo: 'Sim', valor: 'R$ 68,90' },
        { data: '05/07/2026', descricao: 'Medicamento não previsto no plano', notaRecibo: 'Sim', valor: 'R$ 45,30' },
      ],
      totalReembolso: 114.20,
      formaDevolucao: '( ) PIX (X) Desconto em fatura ( ) Transferência',
      chavePixDados: 'Desconto na próxima fatura',
      signatarios: [
        { nome: 'Patrícia Nogueira Melo', papel: 'Solicitante' },
        { nome: 'Financeiro Doce Cuidado', papel: 'Financeiro — Aprovação' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'reembolso', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'reembolso', campo: 'solicitanteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reembolso', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'reembolso', campo: 'tipo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reembolso', campo: 'despesas', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'reembolso', campo: 'totalReembolso', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'reembolso', campo: 'formaDevolucao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reembolso', campo: 'chavePixDados', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'reembolso', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
