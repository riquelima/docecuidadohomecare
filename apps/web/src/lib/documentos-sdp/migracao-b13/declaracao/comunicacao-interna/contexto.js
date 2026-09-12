/** B13 - Fase 3 (Batch 4) - namespace `comunicacaoInterna` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    comunicacaoInterna: {
      numero: 'CI-2026-045',
      dataEmissao: '14/07/2026',
      para: '( ) Toda a equipe (X) Coordenação ( ) Cuidadores ( ) Financeiro ( ) Outro',
      de: 'Direção Operacional',
      assunto: 'Ajuste no horário de reunião semanal da coordenação',
      urgencia: '( ) Urgente (X) Normal ( ) Para ciência',
      conteudo: 'A reunião semanal da coordenação passa a ocorrer às terças-feiras, 9h, a partir da próxima semana.',
      acaoNecessaria: '( ) Nenhuma ação — apenas para ciência (X) Confirmar recebimento até: 17/07/2026 ( ) Tomar providência ( ) Responder até',
      emitenteNome: 'Direção Operacional Doce Cuidado',
      signatarios: [{ nome: 'Direção Operacional Doce Cuidado', papel: 'Emitente' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'comunicacaoInterna', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoInterna', campo: 'dataEmissao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoInterna', campo: 'para', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoInterna', campo: 'de', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoInterna', campo: 'assunto', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoInterna', campo: 'urgencia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoInterna', campo: 'conteudo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoInterna', campo: 'acaoNecessaria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoInterna', campo: 'emitenteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicacaoInterna', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
