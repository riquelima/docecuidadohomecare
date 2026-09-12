/**
 * B13 - Fase 4B - mapper do template `orcamento-simplificado` (proposta).
 * Namespace `orcamentoSimplificado`. Derivavel do dominio: pacienteNome,
 * responsavelNome (cadeia proposta > lead > paciente/responsavel),
 * cargaHoraria, plantoesMes, valorMensal (de `proposta`/`contrato`). Extras
 * (nao cobertos por nenhum dominio generico): validade, valorDiario,
 * telefoneContato.
 */
import { exigirExtras } from './_shared.js';
import { derivarPacienteNome, derivarResponsavelNome } from './_proposta_helpers.js';

export function mapearContextoOrcamentoSimplificado(contextoRaw, extras) {
  exigirExtras(extras, ['validade', 'valorDiario', 'telefoneContato'], 'OrcamentoSimplificado');
  const { proposta = {}, contrato = {} } = contextoRaw ?? {};
  return {
    orcamentoSimplificado: {
      pacienteNome: derivarPacienteNome(contextoRaw ?? {}),
      responsavelNome: derivarResponsavelNome(contextoRaw ?? {}),
      validade: extras.validade,
      cargaHoraria: contrato.carga_horaria || proposta.tipo_atendimento || '',
      plantoesMes: proposta.quantidade_plantoes ?? contrato.plantoes_mes ?? '',
      valorMensal: proposta.valor_mensal ?? contrato.valor_mensal ?? 0,
      valorDiario: extras.valorDiario,
      telefoneContato: extras.telefoneContato,
    },
  };
}
