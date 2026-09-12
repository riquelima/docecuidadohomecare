/** B13 - Fase 3 (Batch 3) - namespace `relatorioAlta` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    relatorioAlta: {
      pacienteNome: 'Antonio Souza Lima',
      pacienteDiagnostico: 'Sequela de AVC isquêmico, hemiparesia à direita',
      responsavelNome: 'Marina Souza Lima',
      dataInicioAtendimento: '2025-09-01',
      dataAlta: '2026-07-10',
      duracaoAtendimento: '10 meses e 9 dias',
      motivoAlta: 'Melhora clínica e independência do paciente',
      estadoAdmissao: 'Paciente admitido com hemiparesia à direita, dependência parcial para AVDs e necessidade de supervisão constante.',
      evolucaoClinica: 'Evolução progressiva e favorável, com ganho de força muscular e maior independência funcional ao longo do atendimento.',
      principaisIntercorrencias: 'Uma internação por infecção urinária em 03/2026, resolvida sem sequelas.',
      estadoAlta: 'Paciente independente para a maioria das AVDs, deambulando com apoio, sem sinais de intercorrência ativa.',
      orientacoesResponsavel: 'Manter acompanhamento ambulatorial de rotina, fisioterapia continuada e dieta orientada pela nutrição.',
      medicamentosAlta: [
        { medicamento: 'Losartana', dose: '50mg', horario: '08h', via: 'Oral' },
        { medicamento: 'AAS', dose: '100mg', horario: '08h', via: 'Oral' },
      ],
      encaminhamentoEspecialidade: 'Neurologia — retorno em 60 dias',
      encaminhamentoExames: 'Hemograma completo e perfil lipídico em 30 dias',
      signatarios: [
        { nome: 'Camila Rocha', papel: 'Enfermeiro(a) Responsável', documento: 'COREN-SP 123456' },
        { nome: 'Marina Souza Lima', papel: 'Responsável pelo Paciente — Ciente das Orientações de Alta' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'relatorioAlta', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'pacienteDiagnostico', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'dataInicioAtendimento', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'dataAlta', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'duracaoAtendimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'motivoAlta', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'estadoAdmissao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'evolucaoClinica', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'principaisIntercorrencias', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'estadoAlta', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'orientacoesResponsavel', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'medicamentosAlta', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'relatorioAlta', campo: 'encaminhamentoEspecialidade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'encaminhamentoExames', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'relatorioAlta', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
