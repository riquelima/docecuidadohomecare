/**
 * B13 - Fase 4B - mapper do template `avaliacao-inicial-enfermagem` (pad).
 * Namespace `avaliacaoInicial`. Derivavel do dominio: pacienteNome,
 * pacienteDataNascimento, pacienteSexo, pacienteEndereco, diagnosticoPrincipal
 * (de `paciente`), responsavelNome, responsavelTelefone (de `responsavel`).
 * `pacienteIdade` nao e um campo persistido (calculado a partir da data de
 * nascimento) - extra. Extras (avaliacao clinica inicial completa, dado de
 * negocio assistencial pontual nao coberto por nenhum dominio generico):
 * enfermeiroNome, enfermeiroCoren, pacienteIdade, diagnosticosAssociados,
 * medicamentosEmUso, alergias, internacoesAnteriores, cirurgias,
 * avaliacaoFisica, avaliacaoFuncional, adaptacoesNecessarias,
 * parecerEnfermagem, signatarios.
 */
import { exigirExtras } from './_shared.js';

export function mapearContextoAvaliacaoInicialEnfermagem(contextoRaw, extras) {
  exigirExtras(extras, ['enfermeiroNome', 'enfermeiroCoren', 'pacienteIdade', 'diagnosticosAssociados', 'medicamentosEmUso', 'alergias', 'internacoesAnteriores', 'cirurgias', 'avaliacaoFisica', 'avaliacaoFuncional', 'adaptacoesNecessarias', 'parecerEnfermagem', 'signatarios'], 'AvaliacaoInicialEnfermagem');
  const { paciente = {}, responsavel = {} } = contextoRaw ?? {};
  return {
    avaliacaoInicial: {
      enfermeiroNome: extras.enfermeiroNome,
      enfermeiroCoren: extras.enfermeiroCoren,
      pacienteNome: paciente.nome || '',
      pacienteDataNascimento: paciente.data_nascimento || '',
      pacienteIdade: extras.pacienteIdade,
      pacienteSexo: paciente.sexo || '',
      pacienteEndereco: paciente.endereco || '',
      responsavelNome: responsavel.nome || '',
      responsavelTelefone: responsavel.telefone || '',
      diagnosticoPrincipal: paciente.diagnostico || '',
      diagnosticosAssociados: extras.diagnosticosAssociados,
      medicamentosEmUso: extras.medicamentosEmUso,
      alergias: extras.alergias,
      internacoesAnteriores: extras.internacoesAnteriores,
      cirurgias: extras.cirurgias,
      avaliacaoFisica: extras.avaliacaoFisica,
      avaliacaoFuncional: extras.avaliacaoFuncional,
      adaptacoesNecessarias: extras.adaptacoesNecessarias,
      parecerEnfermagem: extras.parecerEnfermagem,
      signatarios: extras.signatarios,
    },
  };
}
