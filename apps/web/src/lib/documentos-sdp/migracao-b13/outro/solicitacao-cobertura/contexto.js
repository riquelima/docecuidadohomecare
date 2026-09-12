/** B13 - Fase 3 (Batch 4) - namespace `solicitacaoCobertura` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    solicitacaoCobertura: {
      empresaNomeFantasia: 'Doce Cuidado Home Care',
      dataEmissao: '15/07/2026',
      urgencia: '(X) Alta (responder em até 2h) ( ) Média (até 6h) ( ) Baixa (até 24h)',
      pacienteNome: 'Anísio Ferreira Melo',
      pacienteEndereco: 'Av. Brasil, 1200 — Ribeirão Preto/SP',
      profissionalAusente: 'Katia Lima Rocha',
      turno: '(X) Diurno (7h–19h) ( ) Noturno (19h–7h) ( ) 24h',
      dataHoraCobertura: '16/07/2026 às 07h',
      duracao: '12 horas',
      motivoAusencia: '(X) Doença (atestado pendente) ( ) Emergência familiar ( ) Falta injustificada ( ) Férias/folga',
      funcaoNecessaria: 'Cuidador de Idosos',
      experienciaMinima: '(X) Home care (X) Idosos ( ) Acamados ( ) Alzheimer ( ) Cuidados paliativos',
      requisitosEspeciais: 'Experiência com mobilidade reduzida',
      responsavelNome: 'Marta Ferreira Melo',
      responsavelTelefone: '(16) 99444-5566',
      telefoneCoordenacao: '(16) 3222-1188',
      signatarios: [
        { nome: 'Juliana Prado Mendes', papel: 'Solicitante — Nome e assinatura' },
        { nome: 'Doce Cuidado Home Care', papel: 'Coordenação Operacional' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'solicitacaoCobertura', campo: 'empresaNomeFantasia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'urgencia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'pacienteEndereco', tipo: 'endereco', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'profissionalAusente', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'turno', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'dataHoraCobertura', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'duracao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'motivoAusencia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'funcaoNecessaria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'experienciaMinima', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'requisitosEspeciais', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'responsavelTelefone', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'telefoneCoordenacao', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'solicitacaoCobertura', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
