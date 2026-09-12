/** B13 - Fase 3 (Batch 4) - namespace `memorando` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    memorando: {
      numero: 'MEMO-2026-018',
      de: 'Coordenação de Enfermagem',
      para: 'Direção Administrativa',
      dataEmissao: '15/07/2026',
      assunto: 'Solicitação de reposição de materiais de curativo',
      conteudo: 'Solicitamos a reposição do estoque de materiais de curativo (gazes, ataduras e soro fisiológico) para atendimento das escalas do mês corrente.',
      remetenteNome: 'Coordenação de Enfermagem',
      remetenteCargo: 'Coordenação de Enfermagem — Setor Assistencial',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'memorando', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'memorando', campo: 'de', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'memorando', campo: 'para', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'memorando', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'memorando', campo: 'assunto', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'memorando', campo: 'conteudo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'memorando', campo: 'remetenteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'memorando', campo: 'remetenteCargo', tipo: 'texto', cardinalidade: 'escalar' },
]);
