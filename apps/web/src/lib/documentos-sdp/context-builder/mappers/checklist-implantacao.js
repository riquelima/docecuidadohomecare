/**
 * B13 - Fase 4B - mapper do template `checklist-implantacao` (outro).
 * Namespace `checklistImplantacao`. Derivavel do dominio: pacienteNome (de
 * `paciente`), responsavelNome (de `responsavel`), profissionalNome (de
 * `profissional`), contratoDataInicio (de `contrato.vigencia_inicio`).
 * Extras (checklist operacional de implantacao - listas de conferencia,
 * dado de negocio nao coberto por nenhum dominio generico): empresaNomeFantasia,
 * enfermeiroNome, documentacaoPaciente, documentacaoProfissional,
 * ambienteMateriais, orientacoesFamilia, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoChecklistImplantacao(contextoRaw, extras) {
  exigirExtras(extras, ['empresaNomeFantasia', 'enfermeiroNome', 'documentacaoPaciente', 'documentacaoProfissional', 'ambienteMateriais', 'orientacoesFamilia', 'signatarios'], 'ChecklistImplantacao');
  const { paciente = {}, responsavel = {}, profissional = {}, contrato = {} } = contextoRaw ?? {};
  return {
    checklistImplantacao: {
      empresaNomeFantasia: extras.empresaNomeFantasia,
      contratoDataInicio: contrato.vigencia_inicio || extras.contratoDataInicio || '',
      pacienteNome: paciente.nome || '',
      responsavelNome: responsavel.nome || '',
      profissionalNome: profissional.nome || '',
      enfermeiroNome: extras.enfermeiroNome,
      documentacaoPaciente: extras.documentacaoPaciente,
      documentacaoProfissional: extras.documentacaoProfissional,
      ambienteMateriais: extras.ambienteMateriais,
      orientacoesFamilia: extras.orientacoesFamilia,
      signatarios: extras.signatarios,
    },
  };
}
