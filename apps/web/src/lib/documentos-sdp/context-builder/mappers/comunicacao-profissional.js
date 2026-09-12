/**
 * B13 - Fase 4B - mapper do template `comunicacao-profissional` (outro).
 * Namespace `comunicacaoProfissional`. Derivavel do dominio: profissionalNome
 * (de `profissional`). Extras (conteudo da comunicacao e
 * `empresaNomeFantasia`, nao cobertos por nenhum dominio generico):
 * dataEmissao, profissionalFuncao, empresaNomeFantasia, assunto, conteudo,
 * acaoNecessaria, prazoConfirmacao, telefoneContato, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoComunicacaoProfissional(contextoRaw, extras) {
  exigirExtras(extras, ['dataEmissao', 'profissionalFuncao', 'empresaNomeFantasia', 'assunto', 'conteudo', 'acaoNecessaria', 'prazoConfirmacao', 'telefoneContato', 'signatarios'], 'ComunicacaoProfissional');
  const { profissional = {} } = contextoRaw ?? {};
  return {
    comunicacaoProfissional: {
      dataEmissao: extras.dataEmissao,
      profissionalNome: profissional.nome || '',
      profissionalFuncao: extras.profissionalFuncao,
      empresaNomeFantasia: extras.empresaNomeFantasia,
      assunto: extras.assunto,
      conteudo: extras.conteudo,
      acaoNecessaria: extras.acaoNecessaria,
      prazoConfirmacao: extras.prazoConfirmacao,
      telefoneContato: extras.telefoneContato,
      signatarios: extras.signatarios,
    },
  };
}
