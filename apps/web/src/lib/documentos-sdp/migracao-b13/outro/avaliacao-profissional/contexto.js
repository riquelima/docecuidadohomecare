/** B13 - Fase 3 (Batch 4) - namespace `avaliacaoProfissional` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    avaliacaoProfissional: {
      empresaNomeFantasia: 'Doce Cuidado Home Care',
      dataEmissao: '15/07/2026',
      profissionalNome: 'Renata Alves Nogueira',
      profissionalFuncao: 'Cuidadora de Idosos',
      pacienteNome: 'Sebastião Fontes Lima',
      periodoAvaliado: '01/06/2026 a 30/06/2026',
      avaliadoPor: 'Juliana Prado Mendes',
      cargoAvaliador: 'Coordenadora de Enfermagem',
      criterios: [
        { criterio: 'Pontualidade e assiduidade', nota: '5', observacoes: '' },
        { criterio: 'Apresentação pessoal e higiene', nota: '5', observacoes: '' },
        { criterio: 'Técnica nos cuidados prestados', nota: '4', observacoes: 'Pequenos ajustes em registro de sinais vitais' },
        { criterio: 'Relacionamento com o paciente', nota: '5', observacoes: '' },
        { criterio: 'Relacionamento com a família', nota: '5', observacoes: '' },
        { criterio: 'Comunicação com a coordenação', nota: '4', observacoes: '' },
        { criterio: 'Registro de evoluções e checklists', nota: '4', observacoes: '' },
        { criterio: 'Seguimento do Plano Assistencial', nota: '5', observacoes: '' },
        { criterio: 'Proatividade e iniciativa', nota: '5', observacoes: '' },
        { criterio: 'Ética e sigilo profissional', nota: '5', observacoes: '' },
      ],
      mediaGeral: '4,7',
      pontosFortes: 'Excelente vínculo com paciente e família, alta pontualidade e proatividade nas rotinas de cuidado.',
      pontosMelhoria: 'Aprimorar detalhamento no registro de evoluções de enfermagem.',
      recomendacao: '(X) Manter nas escalas ( ) Manter com acompanhamento ( ) Treinamento recomendado ( ) Desligamento recomendado',
      signatarios: [
        { nome: 'Renata Alves Nogueira', papel: 'Ciente da Avaliação' },
        { nome: 'Juliana Prado Mendes', papel: 'Coordenação / Avaliador' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'avaliacaoProfissional', campo: 'empresaNomeFantasia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'profissionalNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'profissionalFuncao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'periodoAvaliado', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'avaliadoPor', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'cargoAvaliador', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'criterios', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'avaliacaoProfissional', campo: 'mediaGeral', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'pontosFortes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'pontosMelhoria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'recomendacao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoProfissional', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
