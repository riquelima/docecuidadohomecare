/** B13 - Fase 3 (Batch 4) - namespace `comunicacaoProfissional` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    comunicacaoProfissional: {
      dataEmissao: '15/07/2026',
      profissionalNome: 'Douglas Reis Cardoso',
      profissionalFuncao: 'Cuidador de Idosos',
      empresaNomeFantasia: 'Doce Cuidado Home Care',
      assunto: 'Alteração de escala — plantão de 22/07/2026',
      conteudo: 'Seu plantão do dia 22/07/2026 foi remanejado do turno diurno para o turno noturno, a pedido da família do paciente.',
      acaoNecessaria: 'Confirmar ciência da alteração e organizar-se para o novo horário.',
      prazoConfirmacao: '17/07/2026',
      telefoneContato: '(16) 3222-1188',
      signatarios: [
        { nome: 'Doce Cuidado Home Care', papel: 'Coordenação Operacional' },
        { nome: 'Douglas Reis Cardoso', papel: 'Ciente — Assinatura do Profissional' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'comunicacaoProfissional', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoProfissional', campo: 'profissionalNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoProfissional', campo: 'profissionalFuncao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoProfissional', campo: 'empresaNomeFantasia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoProfissional', campo: 'assunto', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoProfissional', campo: 'conteudo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoProfissional', campo: 'acaoNecessaria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoProfissional', campo: 'prazoConfirmacao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoProfissional', campo: 'telefoneContato', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoProfissional', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
