/** B13 - Fase 3 (Batch 4) - namespace `registroOcorrencia` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    registroOcorrencia: {
      numero: 'RO-2026-009',
      dataHora: '15/07/2026 · 14h30',
      pacienteNome: 'Terezinha Alves Duarte',
      profissionalNome: 'Ademir Costa Pinto',
      responsavelNome: 'Solange Alves Duarte',
      registradoPor: 'Juliana Prado Mendes',
      tipoOcorrencia: '(X) Clínica / Assistencial ( ) Comportamental / Disciplinar ( ) Dano ao patrimônio ( ) Conflito interpessoal ( ) Não comparecimento',
      descricao: 'Paciente apresentou queda de leito às 14h, sem lesões aparentes. Sinais vitais verificados imediatamente e mantidos estáveis. Família comunicada.',
      testemunhas: [
        { nome: 'Solange Alves Duarte', vinculo: 'Filha', contato: '(16) 99333-4455' },
      ],
      providencias: 'Realizada avaliação inicial de sinais vitais, acionada enfermagem para avaliação presencial em até 2h.',
      encaminhamento: '(X) Comunicado à família ( ) Advertência verbal ( ) Advertência escrita ( ) Suspensão ( ) Remanejamento de escala ( ) Rescisão',
      signatarios: [
        { nome: 'Ademir Costa Pinto', papel: 'Ciente da Ocorrência' },
        { nome: 'Doce Cuidado Home Care — Coordenação', papel: 'Responsável pelo Registro' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'registroOcorrencia', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroOcorrencia', campo: 'dataHora', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroOcorrencia', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'registroOcorrencia', campo: 'profissionalNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'registroOcorrencia', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroOcorrencia', campo: 'registradoPor', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroOcorrencia', campo: 'tipoOcorrencia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroOcorrencia', campo: 'descricao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroOcorrencia', campo: 'testemunhas', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'registroOcorrencia', campo: 'providencias', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroOcorrencia', campo: 'encaminhamento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'registroOcorrencia', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
