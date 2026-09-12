/**
 * B13 - Fase 4B - mapper do template `estudo-comercial` (proposta).
 * Namespace `estudoComercial`. Derivavel do dominio: pacienteNome (cadeia
 * proposta > lead > paciente), pacienteDiagnostico/pacienteEndereco (de
 * `paciente`), cargaHoraria/valorMensal/plantoesMes/formaCobranca/
 * diaVencimento (de `proposta`/`contrato`). Extras (recomendacao tecnica e
 * dados de idade/plano/elaboracao, nao cobertos por nenhum dominio
 * generico): pacienteIdade, pacientePlanoSaude, modalidadeRecomendada,
 * valorDiario, enfermeiroNome, enfermeiroCoren, elaboradoPor, telefoneContato.
 */
import { exigirExtras } from './_shared.js';
import { derivarPacienteNome } from './_proposta_helpers.js';

export function mapearContextoEstudoComercial(contextoRaw, extras) {
  exigirExtras(extras, ['pacienteIdade', 'pacientePlanoSaude', 'modalidadeRecomendada', 'valorDiario', 'enfermeiroNome', 'enfermeiroCoren', 'elaboradoPor', 'telefoneContato'], 'EstudoComercial');
  const { proposta = {}, contrato = {}, paciente = {} } = contextoRaw ?? {};
  return {
    estudoComercial: {
      pacienteNome: derivarPacienteNome(contextoRaw ?? {}),
      pacienteIdade: extras.pacienteIdade,
      pacienteDiagnostico: paciente.diagnostico || '',
      pacientePlanoSaude: extras.pacientePlanoSaude,
      pacienteEndereco: paciente.endereco || '',
      modalidadeRecomendada: extras.modalidadeRecomendada,
      cargaHoraria: contrato.carga_horaria || proposta.tipo_atendimento || '',
      valorMensal: proposta.valor_mensal ?? contrato.valor_mensal ?? 0,
      valorDiario: extras.valorDiario,
      plantoesMes: proposta.quantidade_plantoes ?? contrato.plantoes_mes ?? '',
      formaCobranca: contrato.forma_cobranca || '',
      diaVencimento: contrato.dia_vencimento != null ? String(contrato.dia_vencimento) : '',
      enfermeiroNome: extras.enfermeiroNome,
      enfermeiroCoren: extras.enfermeiroCoren,
      elaboradoPor: extras.elaboradoPor,
      telefoneContato: extras.telefoneContato,
    },
  };
}
