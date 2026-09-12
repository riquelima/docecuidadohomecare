/**
 * B13 - Fase 4B - mapper do template `solicitacao-cobertura` (outro).
 * Namespace `solicitacaoCobertura`. Derivavel do dominio: pacienteNome,
 * pacienteEndereco (de `paciente`), responsavelNome, responsavelTelefone
 * (de `responsavel`). Extras (dados operacionais da cobertura em si, dado
 * de negocio nao coberto por nenhum dominio generico): empresaNomeFantasia,
 * dataEmissao, urgencia, profissionalAusente, turno, dataHoraCobertura,
 * duracao, motivoAusencia, funcaoNecessaria, experienciaMinima,
 * requisitosEspeciais, telefoneCoordenacao, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoSolicitacaoCobertura(contextoRaw, extras) {
  exigirExtras(extras, ['empresaNomeFantasia', 'dataEmissao', 'urgencia', 'profissionalAusente', 'turno', 'dataHoraCobertura', 'duracao', 'motivoAusencia', 'funcaoNecessaria', 'experienciaMinima', 'requisitosEspeciais', 'telefoneCoordenacao', 'signatarios'], 'SolicitacaoCobertura');
  const { paciente = {}, responsavel = {} } = contextoRaw ?? {};
  return {
    solicitacaoCobertura: {
      empresaNomeFantasia: extras.empresaNomeFantasia,
      dataEmissao: extras.dataEmissao,
      urgencia: extras.urgencia,
      pacienteNome: paciente.nome || '',
      pacienteEndereco: paciente.endereco || '',
      profissionalAusente: extras.profissionalAusente,
      turno: extras.turno,
      dataHoraCobertura: extras.dataHoraCobertura,
      duracao: extras.duracao,
      motivoAusencia: extras.motivoAusencia,
      funcaoNecessaria: extras.funcaoNecessaria,
      experienciaMinima: extras.experienciaMinima,
      requisitosEspeciais: extras.requisitosEspeciais,
      responsavelNome: responsavel.nome || '',
      responsavelTelefone: responsavel.telefone || '',
      telefoneCoordenacao: extras.telefoneCoordenacao,
      signatarios: extras.signatarios,
    },
  };
}
