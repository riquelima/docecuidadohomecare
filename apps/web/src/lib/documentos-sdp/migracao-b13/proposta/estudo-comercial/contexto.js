/** B13 · Fase 3 (Batch 2) — namespace `estudoComercial` (fixture de teste + catálogo). */
export function contextoDeTeste() {
  return {
    estudoComercial: {
      pacienteNome: 'Antonio Souza Lima',
      pacienteIdade: '78 anos',
      pacienteDiagnostico: 'Sequela de AVC, hemiparesia à direita',
      pacientePlanoSaude: 'Particular',
      pacienteEndereco: 'Rua das Acácias, 210, Ribeirão Preto/SP',
      modalidadeRecomendada: '24h Contínuo',
      cargaHoraria: '24 horas',
      valorMensal: 8200,
      valorDiario: 280,
      plantoesMes: 30,
      formaCobranca: 'Mensal fixa',
      diaVencimento: '5',
      enfermeiroNome: 'Enfa. Camila Rocha',
      enfermeiroCoren: 'COREN-SP 123456',
      elaboradoPor: 'Carla Mendes (Consultora Comercial)',
      telefoneContato: '(16) 3600-1234',
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'estudoComercial', campo: 'pacienteNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'pacienteIdade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'pacienteDiagnostico', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'pacientePlanoSaude', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'pacienteEndereco', tipo: 'endereco', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'modalidadeRecomendada', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'cargaHoraria', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'valorMensal', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'valorDiario', tipo: 'moeda', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'plantoesMes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'formaCobranca', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'diaVencimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'enfermeiroNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'enfermeiroCoren', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'elaboradoPor', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'estudoComercial', campo: 'telefoneContato', tipo: 'telefone', cardinalidade: 'escalar' },
]);
