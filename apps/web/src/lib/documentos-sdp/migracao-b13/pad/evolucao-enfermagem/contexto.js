/** B13 - Fase 3 (Batch 3) - namespace `evolucaoEnfermagem` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    evolucaoEnfermagem: {
      pacienteNome: 'Antonio Souza Lima',
      pacienteDiagnostico: 'Sequela de AVC isquêmico, hemiparesia à direita',
      profissionalNome: 'Juliana Prado',
      pressaoArterial: '126/80 mmHg',
      frequenciaCardiaca: '78 bpm',
      frequenciaRespiratoria: '17 irpm',
      temperatura: '36,3 °C',
      saturacaoO2: '98%',
      glicemia: '104 mg/dL',
      estadoGeral: 'Paciente lúcido, orientado, colaborativo, sem sinais de dor ou desconforto.',
      intercorrencias: 'Sem intercorrências no período.',
      alimentacaoHidratacao: 'Boa aceitação da dieta pastosa; ingesta hídrica estimada em 1.500 ml no período.',
      eliminacoes: 'Diurese presente, coloração normal. Evacuação presente, consistência normal.',
      mobilidadePosicionamento: 'Mudança de decúbito realizada a cada 2h; deambulação assistida por 10 minutos.',
      medicacao: 'Medicações administradas conforme prescrição, sem intercorrências.',
      orientacoesFamilia: 'Orientada a familiar quanto à importância da hidratação e mudança de decúbito regular.',
      planoProximoPeriodo: 'Manter monitoramento de sinais vitais e observar sinais de assadura ou lesão de pele.',
      signatarios: [{ nome: 'Juliana Prado', papel: 'Técnica de Enfermagem', documento: 'COREN-SP 987654' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'evolucaoEnfermagem', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'pacienteDiagnostico', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'profissionalNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'pressaoArterial', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'frequenciaCardiaca', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'frequenciaRespiratoria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'temperatura', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'saturacaoO2', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'glicemia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'estadoGeral', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'intercorrencias', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'alimentacaoHidratacao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'eliminacoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'mobilidadePosicionamento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'medicacao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'orientacoesFamilia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'planoProximoPeriodo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'evolucaoEnfermagem', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
