/** B13 - Fase 3 (Batch 4) - namespace `checklistImplantacao` (fixture de teste + catalogo). */
export function contextoDeTeste() {
  return {
    checklistImplantacao: {
      empresaNomeFantasia: 'Doce Cuidado Home Care',
      contratoDataInicio: '20/07/2026',
      pacienteNome: 'Nair Souza Campos',
      responsavelNome: 'Adriana Campos Reis',
      profissionalNome: 'Vagner Lima Souza',
      enfermeiroNome: 'Camila Rocha',
      documentacaoPaciente: [
        { item: 'Contrato de prestação de serviços assinado', ok: 'Sim', responsavel: 'Comercial' },
        { item: 'Termo de Responsabilidade assinado', ok: 'Sim', responsavel: 'Comercial' },
        { item: 'Cópia do documento de identidade do responsável', ok: 'Sim', responsavel: 'Comercial' },
        { item: 'Laudos e receitas médicas atualizadas', ok: 'Sim', responsavel: 'Família' },
        { item: 'Plano Assistencial elaborado e assinado', ok: 'Pendente', responsavel: 'Enfermagem' },
        { item: 'Lista de medicamentos atualizada', ok: 'Sim', responsavel: 'Enfermagem' },
      ],
      documentacaoProfissional: [
        { item: 'Contrato do prestador assinado', ok: 'Sim' },
        { item: 'Termo de Confidencialidade assinado', ok: 'Sim' },
        { item: 'Termo LGPD assinado', ok: 'Sim' },
        { item: 'Documentos pessoais recebidos (RG, CPF, registro)', ok: 'Sim' },
        { item: 'Ordem de Serviço emitida e entregue', ok: 'Sim' },
      ],
      ambienteMateriais: [
        { item: 'Quarto/leito adequado e seguro', ok: 'Sim', observacoes: '' },
        { item: 'Iluminação e ventilação adequadas', ok: 'Sim', observacoes: '' },
        { item: 'Fraldas e materiais de higiene disponíveis', ok: 'Sim', observacoes: '' },
        { item: 'Medicamentos organizados e identificados', ok: 'Sim', observacoes: '' },
        { item: 'Equipamentos necessários disponíveis (cama, cadeira, etc.)', ok: 'Pendente', observacoes: 'Cadeira de banho a caminho' },
        { item: 'Contatos de emergência fixados no local', ok: 'Sim', observacoes: '' },
      ],
      orientacoesFamilia: [
        { item: 'Apresentação da equipe e forma de contato', realizado: 'Sim' },
        { item: 'Explicação do Plano Assistencial', realizado: 'Sim' },
        { item: 'Orientações sobre medicamentos', realizado: 'Sim' },
        { item: 'Processo de comunicação de intercorrências', realizado: 'Sim' },
        { item: 'Forma de pagamento e faturamento', realizado: 'Sim' },
      ],
      signatarios: [
        { nome: 'Adriana Campos Reis', papel: 'Familiar — Implantação concluída' },
        { nome: 'Camila Rocha', papel: 'Enfermeiro(a) — Implantação concluída' },
      ],
    },
  };
}

export const CATALOGO = Object.freeze([
  { namespace: 'checklistImplantacao', campo: 'empresaNomeFantasia', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'checklistImplantacao', campo: 'contratoDataInicio', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'checklistImplantacao', campo: 'pacienteNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'checklistImplantacao', campo: 'responsavelNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'checklistImplantacao', campo: 'profissionalNome', tipo: 'nomeCompleto', cardinalidade: 'escalar' },
  { namespace: 'checklistImplantacao', campo: 'enfermeiroNome', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'checklistImplantacao', campo: 'documentacaoPaciente', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'checklistImplantacao', campo: 'documentacaoProfissional', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'checklistImplantacao', campo: 'ambienteMateriais', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'checklistImplantacao', campo: 'orientacoesFamilia', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'checklistImplantacao', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
]);
