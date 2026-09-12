/** B13 - Fase 3 (Batch 3) - namespace `planoTerapeutico` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    planoTerapeutico: {
      pacienteNome: 'Antonio Souza Lima',
      pacienteIdade: '78 anos',
      diagnosticoPrincipal: 'Sequela de AVC isquêmico, hemiparesia à direita',
      responsavelNome: 'Marina Souza Lima',
      dataInicioAtendimento: '2025-09-01',
      enfermeiroNome: 'Camila Rocha',
      enfermeiroCoren: 'COREN-SP 123456',
      diagnosticosComorbidades: [
        { numero: '1', condicao: 'Sequela de AVC isquêmico, hemiparesia à direita', status: 'Principal' },
        { numero: '2', condicao: 'Hipertensão arterial sistêmica', status: 'Comorbidade' },
        { numero: '3', condicao: 'Diabetes mellitus tipo 2', status: 'Comorbidade' },
      ],
      metasTerapeuticas: [
        { meta: 'Manutenção da integridade da pele sem lesão por pressão', prazo: 'Contínuo', indicador: 'Ausência de LPP' },
        { meta: 'Controle dos sinais vitais dentro dos parâmetros normais', prazo: 'Diário', indicador: 'PA, FC, SatO₂' },
        { meta: 'Nutrição e hidratação adequadas', prazo: 'Diário', indicador: 'Ingesta registrada' },
        { meta: 'Mobilização e prevenção de complicações por imobilismo', prazo: 'Diário', indicador: 'Protocolo de mobilização' },
      ],
      dietaPrescricao: 'Dieta branda hipossódica, fracionada em 6 refeições',
      restricoesAlimentares: 'Restrição de sódio e açúcares simples',
      fisioterapia: 'Prescrita — 3x por semana',
      estimulacaoCognitiva: 'Sim — jogos de memória e leitura assistida',
      medicamentosPrescritos: [
        { medicamento: 'Losartana', dose: '50mg', horario: '08h', via: 'Oral', prescritor: 'Dr. Rafael Nogueira' },
        { medicamento: 'Metformina', dose: '850mg', horario: '08h e 20h', via: 'Oral', prescritor: 'Dr. Rafael Nogueira' },
        { medicamento: 'AAS', dose: '100mg', horario: '08h', via: 'Oral', prescritor: 'Dr. Rafael Nogueira' },
      ],
      alergias: 'Nega alergias medicamentosas conhecidas',
      contraindicacoes: 'Evitar anti-inflamatórios não esteroidais (uso de AAS contínuo)',
      sinaisAlertaSamu: 'Febre alta persistente, confusão mental súbita, dificuldade respiratória, dor torácica',
      cronogramaRevisao: [
        { data: '2026-06-24', tipoRevisao: 'Revisão quinzenal', responsavel: 'Camila Rocha' },
        { data: '2026-07-10', tipoRevisao: 'Revisão mensal', responsavel: 'Camila Rocha' },
      ],
      signatarios: [
        { nome: 'Camila Rocha', papel: 'Enfermeiro(a) Responsável', documento: 'COREN-SP 123456' },
        { nome: 'Marina Souza Lima', papel: 'Responsável — Ciente do Plano' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'planoTerapeutico', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'pacienteIdade', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'diagnosticoPrincipal', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'dataInicioAtendimento', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'enfermeiroNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'enfermeiroCoren', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'diagnosticosComorbidades', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'planoTerapeutico', campo: 'metasTerapeuticas', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'planoTerapeutico', campo: 'dietaPrescricao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'restricoesAlimentares', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'fisioterapia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'estimulacaoCognitiva', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'medicamentosPrescritos', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'planoTerapeutico', campo: 'alergias', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'contraindicacoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'sinaisAlertaSamu', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'planoTerapeutico', campo: 'cronogramaRevisao', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'planoTerapeutico', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
