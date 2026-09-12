/**
 * B13 - Fase 4B - mapper do template `retorno-contratual` (contrato).
 * Namespace `retornoContratual`. Derivavel do dominio: responsavelNome (de
 * `responsavel_financeiro`), pacienteNome (de `paciente`), numero,
 * valorMensal, diaVencimento (de `contrato`). Extras: dataRetorno (data
 * efetiva do retorno, decisao de negocio) e signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoRetornoContratual(contextoRaw, extras) {
  exigirExtras(extras, ['dataRetorno', 'signatarios'], 'RetornoContratual');
  const { paciente = {}, contrato = {}, responsavel_financeiro: respFin = {} } = contextoRaw ?? {};
  return {
    retornoContratual: {
      responsavelNome: respFin.nome || '',
      pacienteNome: paciente.nome || '',
      numero: contrato.numero || '',
      dataRetorno: extras.dataRetorno,
      valorMensal: contrato.valor_mensal ?? 0,
      diaVencimento: contrato.dia_vencimento != null ? String(contrato.dia_vencimento) : '',
      signatarios: extras.signatarios,
    },
  };
}
