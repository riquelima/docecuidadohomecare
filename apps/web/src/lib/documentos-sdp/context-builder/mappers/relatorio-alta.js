/**
 * B13 - Fase 4B - mapper do template `relatorio-alta` (pad). Namespace
 * `relatorioAlta`. Derivavel do dominio: pacienteNome, pacienteDiagnostico
 * (de `paciente`), responsavelNome (de `responsavel`), dataInicioAtendimento
 * (de `contrato.vigencia_inicio`). Extras (fechamento clinico do atendimento
 * - evolucao, intercorrencias, orientacoes de alta - dado de negocio
 * assistencial nao coberto por nenhum dominio generico): dataAlta,
 * duracaoAtendimento, motivoAlta, estadoAdmissao, evolucaoClinica,
 * principaisIntercorrencias, estadoAlta, orientacoesResponsavel,
 * medicamentosAlta, encaminhamentoEspecialidade, encaminhamentoExames,
 * signatarios.
 */
import { exigirExtras } from './_shared.js';

const CAMPOS_EXTRAS = ['dataAlta', 'duracaoAtendimento', 'motivoAlta', 'estadoAdmissao', 'evolucaoClinica', 'principaisIntercorrencias', 'estadoAlta', 'orientacoesResponsavel', 'medicamentosAlta', 'encaminhamentoEspecialidade', 'encaminhamentoExames', 'signatarios'];

export function mapearContextoRelatorioAlta(contextoRaw, extras) {
  exigirExtras(extras, CAMPOS_EXTRAS, 'RelatorioAlta');
  const { paciente = {}, responsavel = {}, contrato = {} } = contextoRaw ?? {};
  const relatorioAlta = {
    pacienteNome: paciente.nome || '',
    pacienteDiagnostico: paciente.diagnostico || '',
    responsavelNome: responsavel.nome || '',
    dataInicioAtendimento: contrato.vigencia_inicio || '',
  };
  for (const campo of CAMPOS_EXTRAS) relatorioAlta[campo] = extras[campo];
  return { relatorioAlta };
}
