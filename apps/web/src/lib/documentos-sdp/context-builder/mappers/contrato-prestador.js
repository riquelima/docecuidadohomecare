/**
 * B13 - Fase 4B - mapper do template `contrato-prestador` (outro).
 * Namespace `contratoPrestador`. Derivavel do dominio: profissionalNome,
 * profissionalCpf (de `profissional`). Extras: profissionalFuncao,
 * dataEmissao, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoContratoPrestador(contextoRaw, extras) {
  exigirExtras(extras, ['profissionalFuncao', 'dataEmissao', 'signatarios'], 'ContratoPrestador');
  const { profissional = {} } = contextoRaw ?? {};
  return {
    contratoPrestador: {
      profissionalNome: profissional.nome || '',
      profissionalCpf: profissional.cpf || '',
      profissionalFuncao: extras.profissionalFuncao,
      dataEmissao: extras.dataEmissao,
      signatarios: extras.signatarios,
    },
  };
}
