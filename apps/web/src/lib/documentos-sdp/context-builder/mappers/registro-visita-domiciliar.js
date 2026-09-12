/**
 * B13 - Fase 4B - mapper do template `registro-visita-domiciliar` (outro).
 * Namespace `registroVisitaDomiciliar`. Derivavel do dominio: pacienteNome,
 * pacienteEndereco (de `paciente`), responsavelNome (de `responsavel`).
 * Extras (relato da visita em si e `empresaNomeFantasia`, nao cobertos por
 * nenhum dominio generico): empresaNomeFantasia, dataHoraEmissao,
 * visitanteEmpresa, dataHoraVisita, objetivoVisita, pontosAbordados,
 * demandas, proximosPassos, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoRegistroVisitaDomiciliar(contextoRaw, extras) {
  exigirExtras(extras, ['empresaNomeFantasia', 'dataHoraEmissao', 'visitanteEmpresa', 'dataHoraVisita', 'objetivoVisita', 'pontosAbordados', 'demandas', 'proximosPassos', 'signatarios'], 'RegistroVisitaDomiciliar');
  const { paciente = {}, responsavel = {} } = contextoRaw ?? {};
  return {
    registroVisitaDomiciliar: {
      empresaNomeFantasia: extras.empresaNomeFantasia,
      dataHoraEmissao: extras.dataHoraEmissao,
      pacienteNome: paciente.nome || '',
      pacienteEndereco: paciente.endereco || '',
      responsavelNome: responsavel.nome || '',
      visitanteEmpresa: extras.visitanteEmpresa,
      dataHoraVisita: extras.dataHoraVisita,
      objetivoVisita: extras.objetivoVisita,
      pontosAbordados: extras.pontosAbordados,
      demandas: extras.demandas,
      proximosPassos: extras.proximosPassos,
      signatarios: extras.signatarios,
    },
  };
}
