/**
 * B13 - Fase 4B - mapper do template `plano-terapeutico` (pad). Namespace
 * `planoTerapeutico`. Derivavel do dominio: pacienteNome, diagnosticoPrincipal
 * (de `paciente`), responsavelNome (de `responsavel`), dataInicioAtendimento
 * (de `contrato.vigencia_inicio`, quando ja formalizado). Extras (plano de
 * cuidados individualizado completo - metas, prescricoes, cronograma - dado
 * de negocio assistencial nao coberto por nenhum dominio generico):
 * pacienteIdade, enfermeiroNome, enfermeiroCoren, diagnosticosComorbidades,
 * metasTerapeuticas, dietaPrescricao, restricoesAlimentares, fisioterapia,
 * estimulacaoCognitiva, medicamentosPrescritos, alergias, contraindicacoes,
 * sinaisAlertaSamu, cronogramaRevisao, signatarios.
 */
import { exigirExtras } from './_shared.js';

const CAMPOS_EXTRAS = ['pacienteIdade', 'enfermeiroNome', 'enfermeiroCoren', 'diagnosticosComorbidades', 'metasTerapeuticas', 'dietaPrescricao', 'restricoesAlimentares', 'fisioterapia', 'estimulacaoCognitiva', 'medicamentosPrescritos', 'alergias', 'contraindicacoes', 'sinaisAlertaSamu', 'cronogramaRevisao', 'signatarios'];

export function mapearContextoPlanoTerapeutico(contextoRaw, extras) {
  exigirExtras(extras, CAMPOS_EXTRAS, 'PlanoTerapeutico');
  const { paciente = {}, responsavel = {}, contrato = {} } = contextoRaw ?? {};
  const planoTerapeutico = {
    pacienteNome: paciente.nome || '',
    diagnosticoPrincipal: paciente.diagnostico || '',
    responsavelNome: responsavel.nome || '',
    dataInicioAtendimento: contrato.vigencia_inicio || '',
  };
  for (const campo of CAMPOS_EXTRAS) planoTerapeutico[campo] = extras[campo];
  return { planoTerapeutico };
}
