/** B13 - Fase 3 (Batch 3) - namespace `avaliacaoEnfermagem` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    avaliacaoEnfermagem: {
      pacienteNome: 'Antonio Souza Lima',
      pacienteDiagnostico: 'Sequela de AVC isquêmico, hemiparesia à direita',
      dataAvaliacao: '2026-06-10',
      enfermeiroNome: 'Camila Rocha',
      enfermeiroCoren: 'COREN-SP 123456',
      cuidadorNome: 'Juliana Prado',
      sinaisVitais: [
        { parametro: 'Pressão Arterial', valor: '126/82 mmHg', referencia: '120/80 mmHg', status: 'Normal' },
        { parametro: 'Frequência Cardíaca', valor: '78 bpm', referencia: '60–100 bpm', status: 'Normal' },
        { parametro: 'Frequência Respiratória', valor: '18 irpm', referencia: '12–20 irpm', status: 'Normal' },
        { parametro: 'Temperatura', valor: '36,4 °C', referencia: '36–37.5 °C', status: 'Normal' },
        { parametro: 'Saturação O₂', valor: '97%', referencia: '≥ 95%', status: 'Normal' },
        { parametro: 'Peso', valor: '74 kg', referencia: '—', status: 'Estável' },
      ],
      estadoGeral: [
        { item: 'Nível de consciência', avaliacao: 'Alerta' },
        { item: 'Comunicação', avaliacao: 'Preservada' },
        { item: 'Mobilidade', avaliacao: 'Assistida' },
        { item: 'Deglutição', avaliacao: 'Preservada' },
        { item: 'Controle esfincteriano', avaliacao: 'Preservado' },
        { item: 'Humor / comportamento', avaliacao: 'Calmo' },
      ],
      integridadePele: [
        { item: 'Estado geral da pele', avaliacao: 'Íntegra' },
        { item: 'Lesão por pressão', avaliacao: 'Ausente' },
        { item: 'Localização (se presente)', avaliacao: '—' },
        { item: 'Outros ferimentos/curativos', avaliacao: 'Nenhum' },
      ],
      nutricaoHidratacao: [
        { item: 'Via de alimentação', avaliacao: 'Oral' },
        { item: 'Aceitação alimentar', avaliacao: 'Boa' },
        { item: 'Hidratação', avaliacao: 'Adequada' },
      ],
      medicamentos: [
        { medicamento: 'Losartana', dose: '50mg', horario: '08h', via: 'Oral', observacoes: '' },
        { medicamento: 'Metformina', dose: '850mg', horario: '08h e 20h', via: 'Oral', observacoes: 'Após refeições' },
        { medicamento: 'AAS', dose: '100mg', horario: '08h', via: 'Oral', observacoes: '' },
      ],
      intercorrencias: 'Sem intercorrências desde a última avaliação.',
      condutaOrientacoes: 'Mantida conduta atual. Orientada a família quanto à hidratação e prevenção de lesões por pressão.',
      proximaAvaliacaoData: '2026-06-24',
      signatarios: [{ nome: 'Camila Rocha', papel: 'Enfermeiro(a) Responsável', documento: 'COREN-SP 123456' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'avaliacaoEnfermagem', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoEnfermagem', campo: 'pacienteDiagnostico', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoEnfermagem', campo: 'dataAvaliacao', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoEnfermagem', campo: 'enfermeiroNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoEnfermagem', campo: 'enfermeiroCoren', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoEnfermagem', campo: 'cuidadorNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoEnfermagem', campo: 'sinaisVitais', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'avaliacaoEnfermagem', campo: 'estadoGeral', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'avaliacaoEnfermagem', campo: 'integridadePele', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'avaliacaoEnfermagem', campo: 'nutricaoHidratacao', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'avaliacaoEnfermagem', campo: 'medicamentos', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'avaliacaoEnfermagem', campo: 'intercorrencias', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoEnfermagem', campo: 'condutaOrientacoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoEnfermagem', campo: 'proximaAvaliacaoData', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'avaliacaoEnfermagem', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
