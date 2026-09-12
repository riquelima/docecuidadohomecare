/**
 * B13 - Fase 4B - mapper do template `distrato-contratual` (contrato).
 * Namespace `distratoContratual`. Derivavel do dominio: numero,
 * dataInicioContratoOriginal (de `contrato`), responsavelNome,
 * responsavelCpf (de `responsavel_financeiro`), pacienteNome (de
 * `paciente`). Extras: dataEncerramento (data efetiva do distrato, decisao
 * de negocio nao presente no `contrato.status`) e signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoDistratoContratual(contextoRaw, extras) {
  exigirExtras(extras, ['dataEncerramento', 'signatarios'], 'DistratoContratual');
  const { paciente = {}, contrato = {}, responsavel_financeiro: respFin = {} } = contextoRaw ?? {};
  return {
    distratoContratual: {
      numero: contrato.numero || '',
      dataInicioContratoOriginal: contrato.vigencia_inicio || '',
      responsavelNome: respFin.nome || '',
      responsavelCpf: respFin.cpf || '',
      pacienteNome: paciente.nome || '',
      dataEncerramento: extras.dataEncerramento,
      signatarios: extras.signatarios,
    },
  };
}
