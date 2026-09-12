/**
 * B13 - Fase 4B - helpers de derivacao compartilhados pelos mappers da
 * categoria `proposta`. Templates comerciais podem ser gerados ANTES de
 * existir um `contrato`/`paciente` formal (estagio de lead/proposta) - por
 * isso a cadeia de fallback prioriza `proposta` > `lead` > `paciente`/
 * `responsavel` (dominio contratual, quando ja existe).
 */
export function derivarPacienteNome({ proposta = {}, lead = {}, paciente = {} }) {
  return proposta.paciente || lead.paciente_nome || paciente.nome || '';
}

export function derivarResponsavelNome({ proposta = {}, lead = {}, responsavel = {} }) {
  return proposta.responsavel_financeiro || lead.responsavel_nome || responsavel.nome || '';
}
