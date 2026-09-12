/**
 * B13 - Fase 4B - mapper do template `prestacao-contas` (recibo). Namespace
 * `prestacaoContas`. Derivavel do dominio: pacienteNome, responsavelNome,
 * contratoNumero. Extras (historico de pagamentos e saldo, dado de negocio
 * nao coberto por nenhum dominio generico): mesAno, historicoPagamentos,
 * saldoEmAberto, observacoes, dataEmissao.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoPrestacaoContas(contextoRaw, extras) {
  exigirExtras(extras, ['mesAno', 'historicoPagamentos', 'saldoEmAberto', 'observacoes', 'dataEmissao'], 'PrestacaoContas');
  const { paciente = {}, responsavel = {}, contrato = {} } = contextoRaw ?? {};
  return {
    prestacaoContas: {
      mesAno: extras.mesAno,
      pacienteNome: paciente.nome || '',
      responsavelNome: responsavel.nome || '',
      contratoNumero: contrato.numero || '',
      historicoPagamentos: extras.historicoPagamentos,
      saldoEmAberto: extras.saldoEmAberto,
      observacoes: extras.observacoes,
      dataEmissao: extras.dataEmissao,
    },
  };
}
