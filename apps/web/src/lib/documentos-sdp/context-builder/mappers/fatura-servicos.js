/**
 * B13 - Fase 4B - mapper do template `fatura-servicos` (recibo).
 * Namespace `faturaServicos`. Derivavel do dominio: pacienteNome,
 * destinatarioNome (responsavel), contratoNumero, diaVencimento,
 * cargaHoraria, plantoesMes, valorMensal (todos de `contrato`). Extras
 * (dados bancarios/numeracao de emissao, nao cobertos por nenhum dominio
 * generico): numero, mesAno, dataEmissao, chavePix, banco, agenciaConta.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoFaturaServicos(contextoRaw, extras) {
  exigirExtras(extras, ['numero', 'mesAno', 'dataEmissao', 'chavePix', 'banco', 'agenciaConta'], 'FaturaServicos');
  const { paciente = {}, responsavel = {}, contrato = {} } = contextoRaw ?? {};
  return {
    faturaServicos: {
      numero: extras.numero,
      mesAno: extras.mesAno,
      destinatarioNome: responsavel.nome || '',
      pacienteNome: paciente.nome || '',
      contratoNumero: contrato.numero || '',
      dataEmissao: extras.dataEmissao,
      diaVencimento: contrato.dia_vencimento != null ? String(contrato.dia_vencimento) : '',
      cargaHoraria: contrato.carga_horaria || '',
      plantoesMes: contrato.plantoes_mes != null ? String(contrato.plantoes_mes) : '',
      valorMensal: contrato.valor_mensal ?? 0,
      chavePix: extras.chavePix,
      banco: extras.banco,
      agenciaConta: extras.agenciaConta,
    },
  };
}
