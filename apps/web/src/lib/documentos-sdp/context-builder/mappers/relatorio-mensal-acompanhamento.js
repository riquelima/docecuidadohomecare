/**
 * B13 - Fase 4B - mapper do template `relatorio-mensal-acompanhamento`
 * (pad). Namespace `relatorioMensal`. Derivavel do dominio: pacienteNome
 * (de `paciente`), responsavelNome (de `responsavel`), modalidadeAtendimento
 * (de `contrato.tipo_servico`), cuidadorNome (de `profissional`). Extras
 * (fechamento mensal do acompanhamento - evolucao, medias de sinais vitais,
 * aderencia ao plano - dado de negocio assistencial nao coberto por nenhum
 * dominio generico): periodo, enfermeiroNome, enfermeiroCoren,
 * evolucaoClinica, intercorrencias, sinaisVitaisMedias, aderenciaPlano,
 * avaliacaoEnfermagem, recomendacoes, signatarios.
 */
import { exigirExtras } from './_shared.js';

const CAMPOS_EXTRAS = ['periodo', 'enfermeiroNome', 'enfermeiroCoren', 'evolucaoClinica', 'intercorrencias', 'sinaisVitaisMedias', 'aderenciaPlano', 'avaliacaoEnfermagem', 'recomendacoes', 'signatarios'];

export function mapearContextoRelatorioMensalAcompanhamento(contextoRaw, extras) {
  exigirExtras(extras, CAMPOS_EXTRAS, 'RelatorioMensalAcompanhamento');
  const { paciente = {}, responsavel = {}, contrato = {}, profissional = {} } = contextoRaw ?? {};
  const relatorioMensal = {
    pacienteNome: paciente.nome || '',
    responsavelNome: responsavel.nome || '',
    modalidadeAtendimento: contrato.tipo_servico || '',
    cuidadorNome: profissional.nome || '',
  };
  for (const campo of CAMPOS_EXTRAS) relatorioMensal[campo] = extras[campo];
  return { relatorioMensal };
}
