/** B13 - Fase 3 (Batch 4) - namespace `comunicacaoCliente` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    comunicacaoCliente: {
      dataEmissao: '15/07/2026',
      responsavelNome: 'Heloísa Martins Vidal',
      pacienteNome: 'Aparecido Martins',
      assunto: 'Troca temporária de cuidador(a) por período de férias',
      conteudo: 'Informamos que, entre os dias 20 e 27/07/2026, o(a) cuidador(a) titular estará em período de férias. O atendimento será mantido normalmente por profissional substituto(a), já apresentado(a) à família.',
      acoesFamilia: 'Nenhuma ação necessária — apenas para ciência.',
      prazoResposta: '18/07/2026',
      telefoneContato: '(16) 3222-1188',
      signatarios: [{ nome: 'Doce Cuidado Home Care', papel: 'Coordenação Operacional' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'comunicacaoCliente', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoCliente', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoCliente', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoCliente', campo: 'assunto', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoCliente', campo: 'conteudo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoCliente', campo: 'acoesFamilia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoCliente', campo: 'prazoResposta', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoCliente', campo: 'telefoneContato', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoCliente', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
