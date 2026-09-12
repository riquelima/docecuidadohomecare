/**
 * B13 - Fase 4B - mapper do template `procuracao` (contrato). Namespace
 * `procuracao`. Derivavel do dominio: outorganteNome, outorganteCpf (de
 * `responsavel` - quem outorga poderes e o responsavel pelo paciente),
 * pacienteNome (de `paciente`). Extras: outorganteRg (nao existe campo RG
 * em nenhuma collection de dominio), outorganteEndereco (endereco do
 * outorgante pode diferir do endereco do paciente), signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoProcuracao(contextoRaw, extras) {
  exigirExtras(extras, ['outorganteRg', 'outorganteEndereco', 'signatarios'], 'Procuracao');
  const { paciente = {}, responsavel = {} } = contextoRaw ?? {};
  return {
    procuracao: {
      outorganteNome: responsavel.nome || '',
      outorganteRg: extras.outorganteRg,
      outorganteCpf: responsavel.cpf || '',
      outorganteEndereco: extras.outorganteEndereco,
      pacienteNome: paciente.nome || '',
      signatarios: extras.signatarios,
    },
  };
}
