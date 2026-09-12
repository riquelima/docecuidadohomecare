/**
 * B13 - Fase 4B - mapper do template `registro-ocorrencia` (outro).
 * Namespace `registroOcorrencia`. Derivavel do dominio: pacienteNome (de
 * `paciente`), profissionalNome (de `profissional`), responsavelNome (de
 * `responsavel`). Extras (relato da ocorrencia em si, dado de negocio nao
 * coberto por nenhum dominio generico): numero, dataHora, registradoPor,
 * tipoOcorrencia, descricao, testemunhas, providencias, encaminhamento,
 * signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoRegistroOcorrencia(contextoRaw, extras) {
  exigirExtras(extras, ['numero', 'dataHora', 'registradoPor', 'tipoOcorrencia', 'descricao', 'testemunhas', 'providencias', 'encaminhamento', 'signatarios'], 'RegistroOcorrencia');
  const { paciente = {}, profissional = {}, responsavel = {} } = contextoRaw ?? {};
  return {
    registroOcorrencia: {
      numero: extras.numero,
      dataHora: extras.dataHora,
      pacienteNome: paciente.nome || '',
      profissionalNome: profissional.nome || '',
      responsavelNome: responsavel.nome || '',
      registradoPor: extras.registradoPor,
      tipoOcorrencia: extras.tipoOcorrencia,
      descricao: extras.descricao,
      testemunhas: extras.testemunhas,
      providencias: extras.providencias,
      encaminhamento: extras.encaminhamento,
      signatarios: extras.signatarios,
    },
  };
}
