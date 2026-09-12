/**
 * B13 - Fase 4B - mapper do template `carta-negociacao` (proposta).
 * Namespace `cartaNegociacao`. Derivavel do dominio: responsavelNome,
 * pacienteNome (cadeia proposta > lead > paciente/responsavel), valorMensal,
 * dataInicio (de `proposta.valor_mensal`/`proposta.inicio_previsto_atendimento`,
 * com fallback para `contrato` se ja formalizado). Extras (condicoes de
 * cobranca negociadas): formaCobranca, diaVencimento, signatarios.
 */
import { exigirExtras } from './_shared.js';
import { derivarPacienteNome, derivarResponsavelNome } from './_proposta_helpers.js';

export function mapearContextoCartaNegociacao(contextoRaw, extras) {
  exigirExtras(extras, ['formaCobranca', 'diaVencimento', 'signatarios'], 'CartaNegociacao');
  const { proposta = {}, contrato = {} } = contextoRaw ?? {};
  return {
    cartaNegociacao: {
      responsavelNome: derivarResponsavelNome(contextoRaw ?? {}),
      pacienteNome: derivarPacienteNome(contextoRaw ?? {}),
      valorMensal: proposta.valor_mensal ?? contrato.valor_mensal ?? 0,
      dataInicio: proposta.inicio_previsto_atendimento || contrato.vigencia_inicio || '',
      formaCobranca: extras.formaCobranca,
      diaVencimento: extras.diaVencimento,
      signatarios: extras.signatarios,
    },
  };
}
