/**
 * B13 - Fase 4B - mapper do template `suspensao-prestador` (outro).
 * Namespace `suspensaoPrestador`. Derivavel do dominio: profissionalNome
 * (de `profissional`). Extras (conteudo disciplinar, dado de negocio nao
 * coberto por nenhum dominio generico): dataEmissao, profissionalFuncao,
 * empresaNomeFantasia, periodoDias, motivo, condicaoRetorno, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoSuspensaoPrestador(contextoRaw, extras) {
  exigirExtras(extras, ['dataEmissao', 'profissionalFuncao', 'empresaNomeFantasia', 'periodoDias', 'motivo', 'condicaoRetorno', 'signatarios'], 'SuspensaoPrestador');
  const { profissional = {} } = contextoRaw ?? {};
  return {
    suspensaoPrestador: {
      dataEmissao: extras.dataEmissao,
      profissionalNome: profissional.nome || '',
      profissionalFuncao: extras.profissionalFuncao,
      empresaNomeFantasia: extras.empresaNomeFantasia,
      periodoDias: extras.periodoDias,
      motivo: extras.motivo,
      condicaoRetorno: extras.condicaoRetorno,
      signatarios: extras.signatarios,
    },
  };
}
