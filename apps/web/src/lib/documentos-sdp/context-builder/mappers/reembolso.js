/**
 * B13 - Fase 4B - mapper do template `reembolso` (recibo). Namespace
 * `reembolso`. Derivavel do dominio: pacienteNome, solicitanteNome
 * (responsavel). Extras (despesas e forma de devolucao, dado de negocio nao
 * coberto por nenhum dominio generico): dataEmissao, tipo, despesas,
 * totalReembolso, formaDevolucao, chavePixDados, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoReembolso(contextoRaw, extras) {
  exigirExtras(extras, ['dataEmissao', 'tipo', 'despesas', 'totalReembolso', 'formaDevolucao', 'chavePixDados', 'signatarios'], 'Reembolso');
  const { paciente = {}, responsavel = {} } = contextoRaw ?? {};
  return {
    reembolso: {
      dataEmissao: extras.dataEmissao,
      solicitanteNome: responsavel.nome || '',
      pacienteNome: paciente.nome || '',
      tipo: extras.tipo,
      despesas: extras.despesas,
      totalReembolso: extras.totalReembolso,
      formaDevolucao: extras.formaDevolucao,
      chavePixDados: extras.chavePixDados,
      signatarios: extras.signatarios,
    },
  };
}
