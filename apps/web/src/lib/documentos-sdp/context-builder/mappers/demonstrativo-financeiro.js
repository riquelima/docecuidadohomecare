/**
 * B13 - Fase 4B - mapper do template `demonstrativo-financeiro` (recibo).
 * Projeta o contexto cru do Context Builder + extras de negocio para o
 * namespace `demonstrativoFinanceiro` esperado pelo template (ver
 * migracao-b13/recibo/demonstrativo-financeiro/contexto.js).
 *
 * Derivavel do dominio: pacienteNome, responsavelNome, contratoNumero.
 * Extras obrigatorios (dado de negocio nao coberto por nenhum dominio
 * generico do Context Builder - lancamentos do mes, totais, situacao de
 * pagamento, observacoes, painel de assinaturas): mesAno, servicos,
 * totalDoMes, valorFaturado, valorPago, saldo, situacao, dataPagamento,
 * observacoes, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoDemonstrativoFinanceiro(contextoRaw, extras) {
  exigirExtras(
    extras,
    ['mesAno', 'servicos', 'totalDoMes', 'valorFaturado', 'valorPago', 'saldo', 'situacao', 'dataPagamento', 'observacoes', 'signatarios'],
    'DemonstrativoFinanceiro'
  );
  const { paciente = {}, responsavel = {}, contrato = {} } = contextoRaw ?? {};
  return {
    demonstrativoFinanceiro: {
      pacienteNome: paciente.nome || '',
      responsavelNome: responsavel.nome || '',
      contratoNumero: contrato.numero || '',
      mesAno: extras.mesAno,
      servicos: extras.servicos,
      totalDoMes: extras.totalDoMes,
      valorFaturado: extras.valorFaturado,
      valorPago: extras.valorPago,
      saldo: extras.saldo,
      situacao: extras.situacao,
      dataPagamento: extras.dataPagamento,
      observacoes: extras.observacoes,
      signatarios: extras.signatarios,
    },
  };
}
