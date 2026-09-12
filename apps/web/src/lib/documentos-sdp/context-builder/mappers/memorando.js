/**
 * B13 - Fase 4B - mapper do template `memorando` (declaracao). Namespace
 * `memorando`. Comunicado interno entre setores - generico, sem relacao com
 * dominios assistenciais/contratuais. `remetenteNome` e derivavel do
 * usuario autenticado; os demais campos sao conteudo de negocio (extras).
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoMemorando(contextoRaw, extras) {
  exigirExtras(extras, ['numero', 'de', 'para', 'dataEmissao', 'assunto', 'conteudo', 'remetenteCargo'], 'Memorando');
  const { usuario = {} } = contextoRaw ?? {};
  return {
    memorando: {
      numero: extras.numero,
      de: extras.de,
      para: extras.para,
      dataEmissao: extras.dataEmissao,
      assunto: extras.assunto,
      conteudo: extras.conteudo,
      remetenteNome: extras.remetenteNome || usuario.nome || '',
      remetenteCargo: extras.remetenteCargo,
    },
  };
}
