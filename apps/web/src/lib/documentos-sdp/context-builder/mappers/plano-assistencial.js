/**
 * B13 - Fase 4B - mapper do template piloto `plano-assistencial` (codigo
 * real `piloto-plano-assistencial`, categoria pad). Namespace
 * `planoAssistencial`. Derivavel do dominio: pacienteNome,
 * pacienteDataNascimento, pacienteSexo, pacienteCpf, pacienteEndereco,
 * diagnosticoPrincipal (de `paciente`), responsavelNome, responsavelTelefone,
 * responsavelCpf (de `responsavel`), modalidadeAtendimento, cargaHoraria
 * (de `contrato`). `pacienteIdade` nao e persistido (calculado). Extras
 * (avaliacao clinica de elaboracao do plano - dado de negocio assistencial
 * nao coberto por nenhum dominio generico): enfermeiroNome, enfermeiroCoren,
 * pacienteIdade, diagnosticosSecundarios, estadoGeral, grauDependencia,
 * medicoResponsavel, contatoMedico, cuidadorTitular, necessidades.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoPlanoAssistencial(contextoRaw, extras) {
  exigirExtras(extras, ['enfermeiroNome', 'enfermeiroCoren', 'pacienteIdade', 'diagnosticosSecundarios', 'estadoGeral', 'grauDependencia', 'medicoResponsavel', 'contatoMedico', 'cuidadorTitular', 'necessidades'], 'PlanoAssistencial');
  const { paciente = {}, responsavel = {}, contrato = {} } = contextoRaw ?? {};
  return {
    planoAssistencial: {
      enfermeiroNome: extras.enfermeiroNome,
      enfermeiroCoren: extras.enfermeiroCoren,
      pacienteNome: paciente.nome || '',
      pacienteDataNascimento: paciente.data_nascimento || '',
      pacienteIdade: extras.pacienteIdade,
      pacienteSexo: paciente.sexo || '',
      pacienteCpf: paciente.cpf || '',
      pacienteEndereco: paciente.endereco || '',
      responsavelNome: responsavel.nome || '',
      responsavelTelefone: responsavel.telefone || '',
      responsavelCpf: responsavel.cpf || '',
      diagnosticoPrincipal: paciente.diagnostico || '',
      diagnosticosSecundarios: extras.diagnosticosSecundarios,
      estadoGeral: extras.estadoGeral,
      grauDependencia: extras.grauDependencia,
      medicoResponsavel: extras.medicoResponsavel,
      contatoMedico: extras.contatoMedico,
      cuidadorTitular: extras.cuidadorTitular,
      modalidadeAtendimento: contrato.tipo_servico || '',
      cargaHoraria: contrato.carga_horaria || '',
      necessidades: extras.necessidades,
    },
  };
}
