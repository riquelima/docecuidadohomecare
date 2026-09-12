/**
 * B13 - Fase 4B - mapper do template `oficio` (declaracao). Namespace
 * `oficio`. Correspondencia oficial a instituicao externa - generico, sem
 * relacao com dominios assistenciais/contratuais. Todos os campos sao
 * conteudo de negocio da correspondencia (extras).
 */
import { exigirExtras } from './_shared.js';

const CAMPOS = ['numero', 'ano', 'dataEmissao', 'destinatarioNome', 'destinatarioCargo', 'destinatarioInstituicao', 'saudacaoDestinatario', 'conteudo', 'telefoneContato', 'emailContato', 'signatarios'];

export function mapearContextoOficio(_contextoRaw, extras) {
  exigirExtras(extras, CAMPOS, 'Oficio');
  const oficio = {};
  for (const campo of CAMPOS) oficio[campo] = extras[campo];
  return { oficio };
}
