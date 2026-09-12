/**
 * B13 - Fase 4B - mapper do template `checklist-assistencial` (pad).
 * Namespace `checklistAssistencial`. Derivavel do dominio: pacienteNome (de
 * `paciente`), profissionalNome (de `profissional`). Extras (checklist do
 * turno - higiene, alimentacao, mobilizacao, sinais vitais - dado de
 * negocio assistencial pontual, nao coberto por nenhum dominio generico):
 * horarioEntrada, horarioSaida, higieneConforto, alimentacaoMedicacao,
 * mobilizacaoPosicionamento, sinaisVitais, ocorrenciasObservacoes,
 * signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoChecklistAssistencial(contextoRaw, extras) {
  exigirExtras(extras, ['horarioEntrada', 'horarioSaida', 'higieneConforto', 'alimentacaoMedicacao', 'mobilizacaoPosicionamento', 'sinaisVitais', 'ocorrenciasObservacoes', 'signatarios'], 'ChecklistAssistencial');
  const { paciente = {}, profissional = {} } = contextoRaw ?? {};
  return {
    checklistAssistencial: {
      pacienteNome: paciente.nome || '',
      profissionalNome: profissional.nome || '',
      horarioEntrada: extras.horarioEntrada,
      horarioSaida: extras.horarioSaida,
      higieneConforto: extras.higieneConforto,
      alimentacaoMedicacao: extras.alimentacaoMedicacao,
      mobilizacaoPosicionamento: extras.mobilizacaoPosicionamento,
      sinaisVitais: extras.sinaisVitais,
      ocorrenciasObservacoes: extras.ocorrenciasObservacoes,
      signatarios: extras.signatarios,
    },
  };
}
