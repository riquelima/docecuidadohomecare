/**
 * B13 - Fase 4B - mapper do template `renovacao-contratual` (contrato).
 * Namespace `renovacaoContratual`. Derivavel do dominio: numero,
 * dataInicioOriginal, dataFimOriginal (de `contrato`), responsavelNome,
 * responsavelCpf (de `responsavel_financeiro`), pacienteNome (de
 * `paciente`). Extras (condicoes da renovacao - podem diferir do contrato
 * vigente): valorMensal, diaVencimento, formaCobranca, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoRenovacaoContratual(contextoRaw, extras) {
  exigirExtras(extras, ['valorMensal', 'diaVencimento', 'formaCobranca', 'signatarios'], 'RenovacaoContratual');
  const { paciente = {}, contrato = {}, responsavel_financeiro: respFin = {} } = contextoRaw ?? {};
  return {
    renovacaoContratual: {
      numero: contrato.numero || '',
      dataInicioOriginal: contrato.vigencia_inicio || '',
      dataFimOriginal: contrato.vigencia_fim || '',
      responsavelNome: respFin.nome || '',
      responsavelCpf: respFin.cpf || '',
      pacienteNome: paciente.nome || '',
      valorMensal: extras.valorMensal,
      diaVencimento: extras.diaVencimento,
      formaCobranca: extras.formaCobranca,
      signatarios: extras.signatarios,
    },
  };
}
