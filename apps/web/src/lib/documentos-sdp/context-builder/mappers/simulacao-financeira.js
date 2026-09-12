/**
 * B13 - Fase 4B - mapper do template `simulacao-financeira` (proposta).
 * Namespace `simulacaoFinanceira`. Derivavel do dominio: pacienteNome,
 * responsavelNome (cadeia proposta > lead > paciente/responsavel),
 * cargaHoraria, plantoesMes, valorMensal, diaVencimento (de
 * `proposta`/`contrato`). Extras: valorDiario (nao presente em `proposta`)
 * e signatarios.
 */
import { exigirExtras } from './_shared.js';
import { derivarPacienteNome, derivarResponsavelNome } from './_proposta_helpers.js';

export function mapearContextoSimulacaoFinanceira(contextoRaw, extras) {
  exigirExtras(extras, ['valorDiario', 'signatarios'], 'SimulacaoFinanceira');
  const { proposta = {}, contrato = {} } = contextoRaw ?? {};
  return {
    simulacaoFinanceira: {
      pacienteNome: derivarPacienteNome(contextoRaw ?? {}),
      responsavelNome: derivarResponsavelNome(contextoRaw ?? {}),
      cargaHoraria: contrato.carga_horaria || proposta.tipo_atendimento || '',
      plantoesMes: proposta.quantidade_plantoes ?? contrato.plantoes_mes ?? '',
      valorMensal: proposta.valor_mensal ?? contrato.valor_mensal ?? 0,
      valorDiario: extras.valorDiario,
      diaVencimento: contrato.dia_vencimento != null ? String(contrato.dia_vencimento) : '',
      signatarios: extras.signatarios,
    },
  };
}
