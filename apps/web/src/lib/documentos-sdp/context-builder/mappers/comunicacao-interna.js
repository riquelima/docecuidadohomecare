/**
 * B13 - Fase 4B - mapper do template `comunicacao-interna` (declaracao).
 * Namespace `comunicacaoInterna`. Comunicado interno generico - nao tem
 * relacao com dominios assistenciais/contratuais. `emitenteNome` e
 * derivavel do usuario autenticado que emite o documento; os demais campos
 * sao conteudo de negocio da comunicacao (extras).
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoComunicacaoInterna(contextoRaw, extras) {
  exigirExtras(extras, ['numero', 'dataEmissao', 'para', 'de', 'assunto', 'urgencia', 'conteudo', 'acaoNecessaria', 'signatarios'], 'ComunicacaoInterna');
  const { usuario = {} } = contextoRaw ?? {};
  return {
    comunicacaoInterna: {
      numero: extras.numero,
      dataEmissao: extras.dataEmissao,
      para: extras.para,
      de: extras.de,
      assunto: extras.assunto,
      urgencia: extras.urgencia,
      conteudo: extras.conteudo,
      acaoNecessaria: extras.acaoNecessaria,
      emitenteNome: extras.emitenteNome || usuario.nome || '',
      signatarios: extras.signatarios,
    },
  };
}
