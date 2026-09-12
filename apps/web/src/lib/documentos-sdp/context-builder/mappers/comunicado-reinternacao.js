/**
 * B13 - Fase 4B - mapper do template `comunicado-reinternacao` (pad).
 * Namespace `comunicadoReinternacao`. Derivavel do dominio: pacienteNome
 * (de `paciente`), responsavelNome (de `responsavel`). Extras (relato do
 * evento de reinternacao - dado de negocio assistencial pontual, nao
 * coberto por nenhum dominio generico): dataOcorrencia, horarioOcorrencia,
 * cuidadorPresente, notificadoPor, motivoReinternacao, sinaisSintomas,
 * providencias, hospitalNome, hospitalEndereco, hospitalContato,
 * hospitalMedicoResponsavel, observacoesAdicionais, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoComunicadoReinternacao(contextoRaw, extras) {
  exigirExtras(extras, ['dataOcorrencia', 'horarioOcorrencia', 'cuidadorPresente', 'notificadoPor', 'motivoReinternacao', 'sinaisSintomas', 'providencias', 'hospitalNome', 'hospitalEndereco', 'hospitalContato', 'hospitalMedicoResponsavel', 'observacoesAdicionais', 'signatarios'], 'ComunicadoReinternacao');
  const { paciente = {}, responsavel = {} } = contextoRaw ?? {};
  return {
    comunicadoReinternacao: {
      pacienteNome: paciente.nome || '',
      responsavelNome: responsavel.nome || '',
      dataOcorrencia: extras.dataOcorrencia,
      horarioOcorrencia: extras.horarioOcorrencia,
      cuidadorPresente: extras.cuidadorPresente,
      notificadoPor: extras.notificadoPor,
      motivoReinternacao: extras.motivoReinternacao,
      sinaisSintomas: extras.sinaisSintomas,
      providencias: extras.providencias,
      hospitalNome: extras.hospitalNome,
      hospitalEndereco: extras.hospitalEndereco,
      hospitalContato: extras.hospitalContato,
      hospitalMedicoResponsavel: extras.hospitalMedicoResponsavel,
      observacoesAdicionais: extras.observacoesAdicionais,
      signatarios: extras.signatarios,
    },
  };
}
