/**
 * B13 - Fase 4B - mapper do template `reajuste-contratual` (contrato).
 * Namespace `reajusteContratual`. Derivavel do dominio: responsavelNome (de
 * `responsavel_financeiro`), pacienteNome (de `paciente`), numero (de
 * `contrato`). Extras (o novo valor e vencimento sao decisao de negocio do
 * reajuste, nao o valor atual do contrato): valorMensalNovo, diaVencimento,
 * signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoReajusteContratual(contextoRaw, extras) {
  exigirExtras(extras, ['valorMensalNovo', 'diaVencimento', 'signatarios'], 'ReajusteContratual');
  const { paciente = {}, contrato = {}, responsavel_financeiro: respFin = {} } = contextoRaw ?? {};
  return {
    reajusteContratual: {
      responsavelNome: respFin.nome || '',
      pacienteNome: paciente.nome || '',
      numero: contrato.numero || '',
      valorMensalNovo: extras.valorMensalNovo,
      diaVencimento: extras.diaVencimento,
      signatarios: extras.signatarios,
    },
  };
}
