/**
 * B13 - Fase 4B - mapper do template `aditivo-contratual` (contrato).
 * Namespace `aditivoContratual`. Derivavel do dominio: numero, dataInicioContratoOriginal
 * (de `contrato.numero`/`contrato.vigencia_inicio`), responsavelNome,
 * responsavelCpf (de `responsavel_financeiro`), pacienteNome, pacienteCpf,
 * pacienteCidade (de `paciente`). Extras: alteracoesDescricao (texto do
 * aditivo em si, dado de negocio nao coberto por nenhum dominio generico) e
 * signatarios (inclui entradas especiais `{papel:'empresa'}` preenchidas
 * pelo SignatureBlock a partir da marca em tempo de render).
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoAditivoContratual(contextoRaw, extras) {
  exigirExtras(extras, ['alteracoesDescricao', 'signatarios'], 'AditivoContratual');
  const { paciente = {}, contrato = {}, responsavel_financeiro: respFin = {} } = contextoRaw ?? {};
  return {
    aditivoContratual: {
      numero: contrato.numero || '',
      dataInicioContratoOriginal: contrato.vigencia_inicio || '',
      responsavelNome: respFin.nome || '',
      responsavelCpf: respFin.cpf || '',
      pacienteNome: paciente.nome || '',
      pacienteCpf: paciente.cpf || '',
      pacienteCidade: paciente.cidade || '',
      alteracoesDescricao: extras.alteracoesDescricao,
      signatarios: extras.signatarios,
    },
  };
}
