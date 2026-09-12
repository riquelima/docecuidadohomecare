/**
 * B13 - Fase 4B - mapper do template `evolucao-enfermagem` (pad).
 * Namespace `evolucaoEnfermagem`. Derivavel do dominio: pacienteNome,
 * pacienteDiagnostico (de `paciente`), profissionalNome (de `profissional`).
 * Extras (evolucao clinica do plantao - sinais vitais pontuais, condutas -
 * dado de negocio assistencial nao coberto por nenhum dominio generico):
 * pressaoArterial, frequenciaCardiaca, frequenciaRespiratoria, temperatura,
 * saturacaoO2, glicemia, estadoGeral, intercorrencias, alimentacaoHidratacao,
 * eliminacoes, mobilidadePosicionamento, medicacao, orientacoesFamilia,
 * planoProximoPeriodo, signatarios.
 */
import { exigirExtras } from './_shared.js';

const CAMPOS_EXTRAS = ['pressaoArterial', 'frequenciaCardiaca', 'frequenciaRespiratoria', 'temperatura', 'saturacaoO2', 'glicemia', 'estadoGeral', 'intercorrencias', 'alimentacaoHidratacao', 'eliminacoes', 'mobilidadePosicionamento', 'medicacao', 'orientacoesFamilia', 'planoProximoPeriodo', 'signatarios'];

export function mapearContextoEvolucaoEnfermagem(contextoRaw, extras) {
  exigirExtras(extras, CAMPOS_EXTRAS, 'EvolucaoEnfermagem');
  const { paciente = {}, profissional = {} } = contextoRaw ?? {};
  const evolucaoEnfermagem = { pacienteNome: paciente.nome || '', pacienteDiagnostico: paciente.diagnostico || '', profissionalNome: profissional.nome || '' };
  for (const campo of CAMPOS_EXTRAS) evolucaoEnfermagem[campo] = extras[campo];
  return { evolucaoEnfermagem };
}
