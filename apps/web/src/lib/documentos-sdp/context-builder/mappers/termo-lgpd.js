/**
 * B13 - Fase 4B - mapper do template `termo-lgpd` (outro). Namespace
 * `termoLgpd`. Derivavel do dominio: profissionalNome, profissionalCpf (de
 * `profissional`). Extras (`empresaRazaoSocial`/`empresaCnpj` nao sao
 * derivaveis - Context Builder nunca monta `empresa`, SC-FUND-02):
 * dataEmissao, empresaRazaoSocial, empresaCnpj, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoTermoLgpd(contextoRaw, extras) {
  exigirExtras(extras, ['dataEmissao', 'empresaRazaoSocial', 'empresaCnpj', 'signatarios'], 'TermoLgpd');
  const { profissional = {} } = contextoRaw ?? {};
  return {
    termoLgpd: {
      dataEmissao: extras.dataEmissao,
      profissionalNome: profissional.nome || '',
      profissionalCpf: profissional.cpf || '',
      empresaRazaoSocial: extras.empresaRazaoSocial,
      empresaCnpj: extras.empresaCnpj,
      signatarios: extras.signatarios,
    },
  };
}
