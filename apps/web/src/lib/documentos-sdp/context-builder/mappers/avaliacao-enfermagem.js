/**
 * B13 - Fase 4B - mapper do template `avaliacao-enfermagem` (pad).
 * Namespace `avaliacaoEnfermagem`. Derivavel do dominio: pacienteNome,
 * pacienteDiagnostico (de `paciente`), cuidadorNome (de `profissional`).
 * Extras (avaliacao clinica do turno - sinais vitais, exame fisico,
 * medicamentos, parecer - dado de negocio assistencial pontual, nao
 * coberto por nenhum dominio generico do Context Builder, que nao modela
 * eventos assistenciais): dataAvaliacao, enfermeiroNome, enfermeiroCoren,
 * sinaisVitais, estadoGeral, integridadePele, nutricaoHidratacao,
 * medicamentos, intercorrencias, condutaOrientacoes, proximaAvaliacaoData,
 * signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoAvaliacaoEnfermagem(contextoRaw, extras) {
  exigirExtras(extras, ['dataAvaliacao', 'enfermeiroNome', 'enfermeiroCoren', 'sinaisVitais', 'estadoGeral', 'integridadePele', 'nutricaoHidratacao', 'medicamentos', 'intercorrencias', 'condutaOrientacoes', 'proximaAvaliacaoData', 'signatarios'], 'AvaliacaoEnfermagem');
  const { paciente = {}, profissional = {} } = contextoRaw ?? {};
  return {
    avaliacaoEnfermagem: {
      pacienteNome: paciente.nome || '',
      pacienteDiagnostico: paciente.diagnostico || '',
      dataAvaliacao: extras.dataAvaliacao,
      enfermeiroNome: extras.enfermeiroNome,
      enfermeiroCoren: extras.enfermeiroCoren,
      cuidadorNome: profissional.nome || '',
      sinaisVitais: extras.sinaisVitais,
      estadoGeral: extras.estadoGeral,
      integridadePele: extras.integridadePele,
      nutricaoHidratacao: extras.nutricaoHidratacao,
      medicamentos: extras.medicamentos,
      intercorrencias: extras.intercorrencias,
      condutaOrientacoes: extras.condutaOrientacoes,
      proximaAvaliacaoData: extras.proximaAvaliacaoData,
      signatarios: extras.signatarios,
    },
  };
}
