/**
 * B13 - Fase 4B - mapper do template `termo-confidencialidade` (outro).
 * Namespace `termoConfidencialidade`. Derivavel do dominio: profissionalNome,
 * profissionalCpf (de `profissional`). Extras (`empresaRazaoSocial` nao e
 * derivavel - Context Builder nunca monta `empresa`, SC-FUND-02): dataEmissao,
 * empresaRazaoSocial, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoTermoConfidencialidade(contextoRaw, extras) {
  exigirExtras(extras, ['dataEmissao', 'empresaRazaoSocial', 'signatarios'], 'TermoConfidencialidade');
  const { profissional = {} } = contextoRaw ?? {};
  return {
    termoConfidencialidade: {
      dataEmissao: extras.dataEmissao,
      profissionalNome: profissional.nome || '',
      profissionalCpf: profissional.cpf || '',
      empresaRazaoSocial: extras.empresaRazaoSocial,
      signatarios: extras.signatarios,
    },
  };
}
