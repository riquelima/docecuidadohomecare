/**
 * B13 - Fase 4B - mapper do template `avaliacao-profissional` (outro).
 * Namespace `avaliacaoProfissional`. Derivavel do dominio: profissionalNome
 * (de `profissional`), pacienteNome (de `paciente`). Extras (avaliacao em
 * si - criterios, notas, pareceres - dado de negocio nao coberto por
 * nenhum dominio generico, e `empresaNomeFantasia` que o Context Builder
 * nunca monta): empresaNomeFantasia, dataEmissao, profissionalFuncao,
 * periodoAvaliado, avaliadoPor, cargoAvaliador, criterios, mediaGeral,
 * pontosFortes, pontosMelhoria, recomendacao, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoAvaliacaoProfissional(contextoRaw, extras) {
  exigirExtras(extras, ['empresaNomeFantasia', 'dataEmissao', 'profissionalFuncao', 'periodoAvaliado', 'avaliadoPor', 'cargoAvaliador', 'criterios', 'mediaGeral', 'pontosFortes', 'pontosMelhoria', 'recomendacao', 'signatarios'], 'AvaliacaoProfissional');
  const { profissional = {}, paciente = {} } = contextoRaw ?? {};
  return {
    avaliacaoProfissional: {
      empresaNomeFantasia: extras.empresaNomeFantasia,
      dataEmissao: extras.dataEmissao,
      profissionalNome: profissional.nome || '',
      profissionalFuncao: extras.profissionalFuncao,
      pacienteNome: paciente.nome || '',
      periodoAvaliado: extras.periodoAvaliado,
      avaliadoPor: extras.avaliadoPor,
      cargoAvaliador: extras.cargoAvaliador,
      criterios: extras.criterios,
      mediaGeral: extras.mediaGeral,
      pontosFortes: extras.pontosFortes,
      pontosMelhoria: extras.pontosMelhoria,
      recomendacao: extras.recomendacao,
      signatarios: extras.signatarios,
    },
  };
}
