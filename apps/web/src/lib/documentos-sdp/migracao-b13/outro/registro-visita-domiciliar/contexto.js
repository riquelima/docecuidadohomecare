/** B13 - Fase 3 (Batch 4) - namespace `registroVisitaDomiciliar` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    registroVisitaDomiciliar: {
      empresaNomeFantasia: 'Doce Cuidado Home Care',
      dataHoraEmissao: '15/07/2026',
      pacienteNome: 'Joaquim Bento Ferreira',
      pacienteEndereco: 'Rua das Palmeiras, 88 — Ribeirão Preto/SP',
      responsavelNome: 'Regina Bento Ferreira',
      visitanteEmpresa: 'Juliana Prado Mendes',
      dataHoraVisita: '15/07/2026 · 10h às 11h',
      objetivoVisita: '(X) Rotina ( ) Resolução de problema ( ) Avaliação ( ) Implantação',
      pontosAbordados: [
        { assunto: 'Satisfação da família com o serviço', status: 'Ótimo' },
        { assunto: 'Desempenho do cuidador em campo', status: 'Bom' },
        { assunto: 'Condições do ambiente de atendimento', status: 'Adequado' },
        { assunto: 'Materiais e medicamentos disponíveis', status: 'Adequado' },
        { assunto: 'Documentação atualizada', status: 'Sim' },
      ],
      demandas: 'Sem demandas pendentes nesta visita.',
      proximosPassos: [
        { acao: 'Agendar próxima visita de acompanhamento', responsavel: 'Coordenação', prazo: '15/08/2026' },
      ],
      signatarios: [
        { nome: 'Regina Bento Ferreira', papel: 'Familiar Presente — Ciente' },
        { nome: 'Juliana Prado Mendes', papel: 'Representante da Empresa' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'registroVisitaDomiciliar', campo: 'empresaNomeFantasia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroVisitaDomiciliar', campo: 'dataHoraEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'registroVisitaDomiciliar', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'registroVisitaDomiciliar', campo: 'pacienteEndereco', tipo: 'endereco', cardinalidade: 'escalar' },
  { namespace: 'registroVisitaDomiciliar', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroVisitaDomiciliar', campo: 'visitanteEmpresa', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroVisitaDomiciliar', campo: 'dataHoraVisita', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroVisitaDomiciliar', campo: 'objetivoVisita', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroVisitaDomiciliar', campo: 'pontosAbordados', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'registroVisitaDomiciliar', campo: 'demandas', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroVisitaDomiciliar', campo: 'proximosPassos', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'registroVisitaDomiciliar', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
