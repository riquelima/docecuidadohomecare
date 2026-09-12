/** B13 - Fase 3 (Batch 3) - namespace `comunicadoReinternacao` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    comunicadoReinternacao: {
      pacienteNome: 'Antonio Souza Lima',
      responsavelNome: 'Marina Souza Lima',
      dataOcorrencia: '2026-06-18',
      horarioOcorrencia: '03h40',
      cuidadorPresente: 'Juliana Prado',
      notificadoPor: 'Camila Rocha',
      motivoReinternacao: 'Paciente apresentou febre alta (39,2°C) associada a hipotensão e confusão mental súbita, compatível com quadro infeccioso agudo.',
      sinaisSintomas: 'Febre 39,2°C, PA 90/60 mmHg, confusão mental, taquicardia (112 bpm).',
      providencias: [
        { acao: 'SAMU acionado', responsavel: 'Juliana Prado', horario: '03h45' },
        { acao: 'Família comunicada', responsavel: 'Camila Rocha', horario: '03h50' },
        { acao: 'Empresa comunicada', responsavel: 'Camila Rocha', horario: '04h00' },
        { acao: 'Paciente transportado', responsavel: 'Equipe SAMU', horario: '04h20' },
        { acao: 'Prontuário enviado', responsavel: 'Camila Rocha', horario: '04h25' },
      ],
      hospitalNome: 'Santa Casa de Ribeirão Preto',
      hospitalEndereco: 'Rua Prudente de Moraes, 100 — Ribeirão Preto/SP',
      hospitalContato: '(16) 3602-1000',
      hospitalMedicoResponsavel: 'Dr. Rafael Nogueira (CRM-SP 654321)',
      observacoesAdicionais: 'Família orientada quanto ao acompanhamento e retorno de informações a cada 24h.',
      signatarios: [
        { nome: 'Juliana Prado', papel: 'Cuidador(a) presente na ocorrência' },
        { nome: 'Camila Rocha', papel: 'Enfermeiro(a) — Notificação', documento: 'COREN-SP 123456' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'comunicadoReinternacao', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'dataOcorrencia', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'horarioOcorrencia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'cuidadorPresente', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'notificadoPor', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'motivoReinternacao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'sinaisSintomas', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'providencias', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'comunicadoReinternacao', campo: 'hospitalNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'hospitalEndereco', tipo: 'endereco', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'hospitalContato', tipo: 'telefone', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'hospitalMedicoResponsavel', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'observacoesAdicionais', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'comunicadoReinternacao', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
