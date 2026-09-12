/**
 * B13 - Fase 4B - mapper do template `escopo-atendimento` (proposta).
 * Namespace `escopoAtendimento`. Derivavel do dominio: pacienteNome (cadeia
 * proposta > lead > paciente), pacienteDiagnostico (de `paciente.diagnostico`),
 * responsavelNome (cadeia), cargaHoraria/dataInicio (de `proposta`/`contrato`).
 * Extras: enfermeiroNome (responsavel tecnico, papel institucional nao
 * modelado em nenhum dominio - `profissional` representa o cuidador, nao
 * necessariamente o enfermeiro responsavel tecnico) e signatarios.
 */
import { exigirExtras } from './_shared.js';
import { derivarPacienteNome, derivarResponsavelNome } from './_proposta_helpers.js';

export function mapearContextoEscopoAtendimento(contextoRaw, extras) {
  exigirExtras(extras, ['enfermeiroNome', 'signatarios'], 'EscopoAtendimento');
  const { proposta = {}, contrato = {}, paciente = {} } = contextoRaw ?? {};
  return {
    escopoAtendimento: {
      pacienteNome: derivarPacienteNome(contextoRaw ?? {}),
      pacienteDiagnostico: paciente.diagnostico || '',
      responsavelNome: derivarResponsavelNome(contextoRaw ?? {}),
      cargaHoraria: contrato.carga_horaria || proposta.tipo_atendimento || '',
      dataInicio: proposta.inicio_previsto_atendimento || contrato.vigencia_inicio || '',
      enfermeiroNome: extras.enfermeiroNome,
      signatarios: extras.signatarios,
    },
  };
}
