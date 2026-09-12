/**
 * B13 - Fase 4B - mapper do template `advertencia` (outro). Namespace
 * `advertencia`. Derivavel do dominio: profissionalNome (de `profissional`).
 * `empresaNomeFantasia` NAO e derivavel do Context Builder (que nunca monta
 * `empresa` - SC-FUND-02, exclusividade do Brand Layer) - extra obrigatorio,
 * assim como o restante do conteudo disciplinar (motivo, datas, base legal).
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoAdvertencia(contextoRaw, extras) {
  exigirExtras(extras, ['dataEmissao', 'profissionalFuncao', 'empresaNomeFantasia', 'motivo', 'datasOcorrencia', 'baseLegal', 'signatarios'], 'Advertencia');
  const { profissional = {} } = contextoRaw ?? {};
  return {
    advertencia: {
      dataEmissao: extras.dataEmissao,
      profissionalNome: profissional.nome || '',
      profissionalFuncao: extras.profissionalFuncao,
      empresaNomeFantasia: extras.empresaNomeFantasia,
      motivo: extras.motivo,
      datasOcorrencia: extras.datasOcorrencia,
      baseLegal: extras.baseLegal,
      signatarios: extras.signatarios,
    },
  };
}
