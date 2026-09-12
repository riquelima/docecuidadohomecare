/**
 * B13 - Fase 4B - mapper do template `suspensao-atendimento` (contrato).
 * Namespace `suspensaoAtendimento`. Derivavel do dominio: numero,
 * responsavelNome, responsavelCpf (de `responsavel_financeiro`),
 * pacienteNome (de `paciente`). Extras (motivo e prazos da suspensao,
 * decisao de negocio pontual): dataSuspensao, motivo, duracaoPrevista,
 * dataRetornoEstimada, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoSuspensaoAtendimento(contextoRaw, extras) {
  exigirExtras(extras, ['dataSuspensao', 'motivo', 'duracaoPrevista', 'dataRetornoEstimada', 'signatarios'], 'SuspensaoAtendimento');
  const { paciente = {}, contrato = {}, responsavel_financeiro: respFin = {} } = contextoRaw ?? {};
  return {
    suspensaoAtendimento: {
      numero: contrato.numero || '',
      responsavelNome: respFin.nome || '',
      responsavelCpf: respFin.cpf || '',
      pacienteNome: paciente.nome || '',
      dataSuspensao: extras.dataSuspensao,
      motivo: extras.motivo,
      duracaoPrevista: extras.duracaoPrevista,
      dataRetornoEstimada: extras.dataRetornoEstimada,
      signatarios: extras.signatarios,
    },
  };
}
