/** B13 · Fase 3 (Batch 1) — namespace `contratoParticularServicos` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    contratoParticularServicos: {
      numero: '0142',
      ano: '2026',
      responsavelNome: 'Marina Souza Lima',
      responsavelEndereco: 'Rua das Acácias, 210, Ribeirão Preto/SP',
      responsavelCpf: '123.456.789-00',
      responsavelRg: '34.567.890-1',
      pacienteEndereco: 'Rua das Acácias, 210, Ribeirão Preto/SP',
      pacienteNome: 'Antonio Souza Lima',
      cargaHoraria: '12',
      valorMensal: 4800,
      formaCobranca: 'boleto bancário mensal',
      valorDiario: 220,
      dataInicio: '2026-08-01',
      signatarios: [
        { nome: 'Marina Souza Lima', papel: 'Contratante' },
        { papel: 'empresa' },
        { papel: 'Testemunha 1' },
        { nome: 'William Galeno Mansur', papel: 'Testemunha 2' },
      ],
      dataGeracao: '17/07/2026',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'contratoParticularServicos', campo: 'numero', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'ano', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'responsavelEndereco', tipo: 'endereco', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'responsavelCpf', tipo: 'cpfCnpj', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'responsavelRg', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'pacienteEndereco', tipo: 'endereco', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'cargaHoraria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'formaCobranca', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'valorDiario', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'dataInicio', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'contratoParticularServicos', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'contratoParticularServicos', campo: 'dataGeracao', tipo: 'texto', cardinalidade: 'escalar' },
]);
