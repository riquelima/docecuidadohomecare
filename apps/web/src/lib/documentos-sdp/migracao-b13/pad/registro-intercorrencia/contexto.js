/** B13 - Fase 3 (Batch 3) - namespace `registroIntercorrencia` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    registroIntercorrencia: {
      pacienteNome: 'Antonio Souza Lima',
      cuidadorPresente: 'Juliana Prado',
      dataOcorrencia: '2026-06-05',
      horarioOcorrencia: '15h20',
      horarioRegistro: '15h35',
      descricaoDetalhada: 'Paciente apresentou episódio de tontura ao levantar-se da cadeira, sem queda, com recuperação espontânea em cerca de 2 minutos.',
      condutaImediata: 'Paciente orientado a permanecer sentado, sinais vitais aferidos (estáveis), família comunicada.',
      encaminhamentos: [
        { acao: 'Família comunicada', realizada: 'Sim', porQuem: 'Juliana Prado' },
        { acao: 'Enfermagem comunicada', realizada: 'Sim', porQuem: 'Juliana Prado' },
        { acao: 'Empresa comunicada', realizada: 'Não', porQuem: '' },
        { acao: 'Médico acionado', realizada: 'Não', porQuem: '' },
        { acao: 'SAMU acionado', realizada: 'Não', porQuem: '' },
        { acao: 'Hospitalização', realizada: 'Não', porQuem: '' },
      ],
      avaliacaoEnfermeiro: 'Episódio compatível com hipotensão postural leve. Recomendada reavaliação de medicação anti-hipertensiva e orientação para mudanças posturais graduais.',
      signatarios: [
        { nome: 'Juliana Prado', papel: 'Cuidador(a) — Relato da Ocorrência' },
        { nome: 'Camila Rocha', papel: 'Enfermeiro(a) — Avaliação e Conduta', documento: 'COREN-SP 123456' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'registroIntercorrencia', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'registroIntercorrencia', campo: 'cuidadorPresente', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroIntercorrencia', campo: 'dataOcorrencia', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'registroIntercorrencia', campo: 'horarioOcorrencia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroIntercorrencia', campo: 'horarioRegistro', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroIntercorrencia', campo: 'descricaoDetalhada', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroIntercorrencia', campo: 'condutaImediata', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroIntercorrencia', campo: 'encaminhamentos', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'registroIntercorrencia', campo: 'avaliacaoEnfermeiro', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroIntercorrencia', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
