/**
 * B13 - Fase 4B - mapper do template `termo-responsabilidade` (contrato).
 * Namespace `termoResponsabilidade`. Derivavel do dominio: responsavelNome,
 * responsavelCpf, responsavelParentesco (de `responsavel`), pacienteNome
 * (de `paciente`). Extras: responsavelRg (nao existe campo RG em nenhuma
 * collection de dominio) e signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoTermoResponsabilidade(contextoRaw, extras) {
  exigirExtras(extras, ['responsavelRg', 'signatarios'], 'TermoResponsabilidade');
  const { paciente = {}, responsavel = {} } = contextoRaw ?? {};
  return {
    termoResponsabilidade: {
      responsavelNome: responsavel.nome || '',
      responsavelCpf: responsavel.cpf || '',
      responsavelRg: extras.responsavelRg,
      responsavelParentesco: responsavel.parentesco || '',
      pacienteNome: paciente.nome || '',
      signatarios: extras.signatarios,
    },
  };
}
