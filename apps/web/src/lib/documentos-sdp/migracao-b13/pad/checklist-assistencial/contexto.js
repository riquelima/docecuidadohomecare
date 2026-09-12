/** B13 - Fase 3 (Batch 3) - namespace `checklistAssistencial` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    checklistAssistencial: {
      pacienteNome: 'Antonio Souza Lima',
      profissionalNome: 'Juliana Prado',
      horarioEntrada: '07h00',
      horarioSaida: '19h00',
      higieneConforto: [
        { atividade: 'Banho (leito / banheiro)', realizado: 'Sim', horario: '08h00', observacoes: '' },
        { atividade: 'Higiene oral', realizado: 'Sim', horario: '08h15', observacoes: '' },
        { atividade: 'Higiene íntima', realizado: 'Sim', horario: '08h00', observacoes: '' },
        { atividade: 'Troca de fraldas', realizado: 'Sim', horario: '12h00', observacoes: '' },
        { atividade: 'Troca de roupas de cama', realizado: 'Sim', horario: '09h00', observacoes: '' },
        { atividade: 'Hidratação da pele', realizado: 'Sim', horario: '08h30', observacoes: '' },
      ],
      alimentacaoMedicacao: [
        { item: 'Café da manhã / refeição', horario1: '08h00', horario2: '—', horario3: '—', observacoes: 'Boa aceitação' },
        { item: 'Almoço / jantar', horario1: '12h30', horario2: '—', horario3: '—', observacoes: '' },
        { item: 'Lanche intermediário', horario1: '10h00', horario2: '16h00', horario3: '—', observacoes: '' },
        { item: 'Hidratação (água/sucos)', horario1: '09h00', horario2: '13h00', horario3: '17h00', observacoes: '' },
        { item: 'Medicamentos (via oral)', horario1: '08h00', horario2: '13h00', horario3: '18h00', observacoes: '' },
      ],
      mobilizacaoPosicionamento: [
        { atividade: 'Mudança de decúbito (a cada 2h)', realizado: 'Sim', horario: '08h / 10h / 12h' },
        { atividade: 'Mobilização passiva membros', realizado: 'Sim', horario: '09h00' },
        { atividade: 'Deambulação assistida', realizado: 'Sim', horario: '11h00' },
        { atividade: 'Sentar à poltrona / cadeira', realizado: 'Sim', horario: '14h00' },
      ],
      sinaisVitais: [
        { parametro: 'Pressão Arterial', manha: '122/80', tarde: '126/82', noite: '—' },
        { parametro: 'FC / Pulso', manha: '74', tarde: '78', noite: '—' },
        { parametro: 'Temperatura', manha: '36,3', tarde: '36,5', noite: '—' },
        { parametro: 'SatO₂', manha: '98%', tarde: '97%', noite: '—' },
        { parametro: 'Glicemia', manha: '96', tarde: '—', noite: '—' },
      ],
      ocorrenciasObservacoes: 'Turno sem intercorrências. Paciente colaborativo e bem disposto.',
      signatarios: [{ nome: 'Juliana Prado', papel: 'Cuidador(a) — Assinatura do Turno' }],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'checklistAssistencial', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'checklistAssistencial', campo: 'profissionalNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'checklistAssistencial', campo: 'horarioEntrada', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'checklistAssistencial', campo: 'horarioSaida', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'checklistAssistencial', campo: 'higieneConforto', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'checklistAssistencial', campo: 'alimentacaoMedicacao', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'checklistAssistencial', campo: 'mobilizacaoPosicionamento', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'checklistAssistencial', campo: 'sinaisVitais', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'checklistAssistencial', campo: 'ocorrenciasObservacoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'checklistAssistencial', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
