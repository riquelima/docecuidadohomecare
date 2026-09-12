/**
 * B13 - Fase 4B - mapper do template `comunicacao-cliente` (outro).
 * Namespace `comunicacaoCliente`. Derivavel do dominio: responsavelNome (de
 * `responsavel`), pacienteNome (de `paciente`). Extras (conteudo da
 * comunicacao, dado de negocio nao coberto por nenhum dominio generico):
 * dataEmissao, assunto, conteudo, acoesFamilia, prazoResposta,
 * telefoneContato, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoComunicacaoCliente(contextoRaw, extras) {
  exigirExtras(extras, ['dataEmissao', 'assunto', 'conteudo', 'acoesFamilia', 'prazoResposta', 'telefoneContato', 'signatarios'], 'ComunicacaoCliente');
  const { responsavel = {}, paciente = {} } = contextoRaw ?? {};
  return {
    comunicacaoCliente: {
      dataEmissao: extras.dataEmissao,
      responsavelNome: responsavel.nome || '',
      pacienteNome: paciente.nome || '',
      assunto: extras.assunto,
      conteudo: extras.conteudo,
      acoesFamilia: extras.acoesFamilia,
      prazoResposta: extras.prazoResposta,
      telefoneContato: extras.telefoneContato,
      signatarios: extras.signatarios,
    },
  };
}
